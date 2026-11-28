import crypto from 'node:crypto';
import { sendEbookDeliveryEmail } from '../../server/lib/mailer';
import { fetchRazorpayQrPayments, getRazorpayCredentials } from '../../server/lib/razorpay';
import {
  SERVER_PRODUCT_CONFIG,
  createSignedDownloadToken,
  sanitizeText,
  verifySignedReceiptToken,
} from '../../server/lib/security';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  const url = new URL(req.url);
  const orderId = sanitizeText(url.searchParams.get('orderId') || '', 64);
  const qrId = sanitizeText(url.searchParams.get('qrId') || '', 80);
  const pollToken = sanitizeText(url.searchParams.get('token') || '', 300);
  const customerName = sanitizeText(url.searchParams.get('name') || '', 100) || 'Reader';
  const customerEmail = sanitizeText(url.searchParams.get('email') || '', 180).toLowerCase();

  const tokenSecret = (process.env.DOWNLOAD_TOKEN_SECRET || '').trim();
  const creds = getRazorpayCredentials();

  if (!tokenSecret || !creds) {
    return Response.json({ error: 'UPI QR verification requires DOWNLOAD_TOKEN_SECRET and Razorpay credentials.' }, { status: 503 });
  }

  const verified = verifySignedReceiptToken({ token: pollToken, secret: tokenSecret });
  if (!verified.valid || verified.payload.orderId !== orderId) {
    return Response.json({ error: 'Invalid QR status token.' }, { status: 401 });
  }

  if (!qrId) {
    return Response.json({ status: 'created', orderId });
  }

  const payments = await fetchRazorpayQrPayments(qrId);
  const validPayment = payments.find(
    (p) =>
      (p.status === 'captured' || p.status === 'authorized') &&
      p.amount === SERVER_PRODUCT_CONFIG.pricePaise &&
      p.currency === SERVER_PRODUCT_CONFIG.currency
  );

  if (!validPayment) {
    return Response.json({ status: 'created', orderId });
  }

  const expiryHours = Math.max(1, Number(process.env.DOWNLOAD_LINK_EXPIRY_HOURS || '24'));
  const expiresAtMs = Date.now() + expiryHours * 60 * 60 * 1000;
  const expiresAt = new Date(expiresAtMs).toISOString();
  const tokenId = crypto.randomBytes(12).toString('hex');

  const signedToken = createSignedDownloadToken({
    orderId,
    tokenId,
    expiresAtMs,
    secret: tokenSecret,
  });

  const origin = (process.env.APP_URL || url.origin).replace(/\/+$/, '');
  const downloadPath = `/api/downloads/${encodeURIComponent(signedToken)}`;
  const downloadUrl = `${origin}${downloadPath}`;
  const supportEmail = (process.env.SUPPORT_EMAIL || 'gyanm775@gmail.com').trim();
  const emailTarget = customerEmail || validPayment.email || '';

  const emailRes = emailTarget
    ? await sendEbookDeliveryEmail({
        toEmail: emailTarget,
        customerName,
        orderId,
        paymentId: validPayment.id,
        downloadUrl,
        expiresAtIso: expiresAt,
        supportEmail,
      })
    : { sent: false, reason: 'Email address not supplied.' };

  return Response.json({
    status: 'paid',
    receipt: {
      verified: true,
      orderId,
      razorpayOrderId: qrId,
      razorpayPaymentId: validPayment.id,
      paymentMethod: 'razorpay_upi_qr',
      customerName,
      customerEmail: emailTarget,
      amountInr: SERVER_PRODUCT_CONFIG.priceInr,
      paidAt: new Date().toISOString(),
      downloadPath,
      downloadExpiresAt: expiresAt,
      maxDownloads: Math.max(1, Number(process.env.DOWNLOAD_MAX_ATTEMPTS || '5')),
      emailSent: emailRes.sent,
      emailMessage: emailRes.sent
        ? `A copy of your download link has been emailed to ${emailTarget}.`
        : 'Your UPI QR payment is verified and your download button below is active immediately.',
    },
  });
}
