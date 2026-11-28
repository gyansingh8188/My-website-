import crypto from 'node:crypto';
import { fetchRazorpayPayment, getRazorpayCredentials } from '../../server/lib/razorpay';
import { sendEbookDeliveryEmail } from '../../server/lib/mailer';
import {
  SERVER_PRODUCT_CONFIG,
  createSignedDownloadToken,
  sanitizeText,
  verifyRazorpayPaymentSignature,
} from '../../server/lib/security';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  const creds = getRazorpayCredentials();
  const tokenSecret = (process.env.DOWNLOAD_TOKEN_SECRET || '').trim();
  if (!creds || !tokenSecret) {
    return Response.json(
      { error: 'Payment verification requires RAZORPAY_KEY_SECRET and DOWNLOAD_TOKEN_SECRET.' },
      { status: 503 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const orderId = sanitizeText(body.orderId, 64);
  const razorpayOrderId = sanitizeText(body.razorpay_order_id, 80);
  const razorpayPaymentId = sanitizeText(body.razorpay_payment_id, 80);
  const razorpaySignature = sanitizeText(body.razorpay_signature, 200);
  const customerName = sanitizeText(body.customerName, 100) || 'Reader';
  const customerEmail = sanitizeText(body.customerEmail, 180).toLowerCase();

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return Response.json({ error: 'Missing required payment verification fields.' }, { status: 400 });
  }

  const validSig = verifyRazorpayPaymentSignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    secret: creds.keySecret,
  });

  if (!validSig) {
    return Response.json({ error: 'Payment signature verification failed.', code: 'INVALID_SIGNATURE' }, { status: 400 });
  }

  const paymentDetails = await fetchRazorpayPayment(razorpayPaymentId);
  if (
    !paymentDetails ||
    paymentDetails.order_id !== razorpayOrderId ||
    paymentDetails.amount !== SERVER_PRODUCT_CONFIG.pricePaise ||
    paymentDetails.currency !== SERVER_PRODUCT_CONFIG.currency ||
    (paymentDetails.status !== 'captured' && paymentDetails.status !== 'authorized')
  ) {
    return Response.json({ error: 'Verified payment record did not match ₹199 INR order.' }, { status: 400 });
  }

  const expiryHours = Math.max(1, Number(process.env.DOWNLOAD_LINK_EXPIRY_HOURS || '24'));
  const expiresAtMs = Date.now() + expiryHours * 60 * 60 * 1000;
  const expiresAt = new Date(expiresAtMs).toISOString();
  const tokenId = crypto.randomBytes(12).toString('hex');
  const resolvedOrderId = orderId || razorpayOrderId;

  const signedToken = createSignedDownloadToken({
    orderId: resolvedOrderId,
    tokenId,
    expiresAtMs,
    secret: tokenSecret,
  });

  const origin = (process.env.APP_URL || new URL(req.url).origin).replace(/\/+$/, '');
  const downloadPath = `/api/downloads/${encodeURIComponent(signedToken)}`;
  const downloadUrl = `${origin}${downloadPath}`;
  const supportEmail = (process.env.SUPPORT_EMAIL || 'gyanm775@gmail.com').trim();

  const emailTarget = customerEmail || paymentDetails.email || '';
  const emailRes = emailTarget
    ? await sendEbookDeliveryEmail({
        toEmail: emailTarget,
        customerName,
        orderId: resolvedOrderId,
        paymentId: razorpayPaymentId,
        downloadUrl,
        expiresAtIso: expiresAt,
        supportEmail,
      })
    : { sent: false, reason: 'No customer email provided.' };

  return Response.json({
    verified: true,
    orderId: resolvedOrderId,
    razorpayOrderId,
    razorpayPaymentId,
    customerName,
    customerEmail: emailTarget,
    amountInr: SERVER_PRODUCT_CONFIG.priceInr,
    paidAt: new Date().toISOString(),
    downloadPath,
    downloadExpiresAt: expiresAt,
    maxDownloads: Math.max(1, Number(process.env.DOWNLOAD_MAX_ATTEMPTS || '5')),
    emailSent: emailRes.sent,
    emailMessage: emailRes.sent
      ? `Your secure download link has been emailed to ${emailTarget}.`
      : 'Your payment is verified and your download button is active immediately.',
  });
}
