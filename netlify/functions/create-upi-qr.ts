import {
  createRazorpayUpiQrCode,
  generateQrDataUrl,
  getMerchantUpiConfig,
  getRazorpayCredentials,
} from '../../server/lib/razorpay';
import {
  SERVER_PRODUCT_CONFIG,
  buildUpiPaymentUri,
  createSignedReceiptToken,
  generateOrderId,
  isValidEmail,
  isValidOptionalPhone,
  normalizeOptionalPhone,
  sanitizeText,
} from '../../server/lib/security';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const name = sanitizeText(body.name, 100);
  const email = sanitizeText(body.email, 180).toLowerCase();
  const phone = normalizeOptionalPhone(body.phone);

  if (name.length < 2) {
    return Response.json({ error: 'Please enter your full name (at least 2 characters).', field: 'name' }, { status: 400 });
  }
  if (!isValidEmail(email)) {
    return Response.json({ error: 'Please enter a valid email address for PDF delivery.', field: 'email' }, { status: 400 });
  }
  if (!isValidOptionalPhone(phone)) {
    return Response.json({ error: 'Please enter a valid 10 to 15 digit mobile number or leave it blank.', field: 'phone' }, { status: 400 });
  }

  const creds = getRazorpayCredentials();
  const merchantUpi = getMerchantUpiConfig();
  const tokenSecret = (process.env.DOWNLOAD_TOKEN_SECRET || '').trim();

  if (!creds && !merchantUpi) {
    return Response.json(
      {
        code: 'UPI_QR_NOT_CONFIGURED',
        error:
          'UPI QR checkout requires RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET (recommended for automatic verification) or MERCHANT_UPI_ID configured in Netlify Environment Variables.',
      },
      { status: 503 }
    );
  }

  const orderId = generateOrderId();
  const pollToken = tokenSecret
    ? createSignedReceiptToken({
        orderId,
        expiresAtMs: Date.now() + 2 * 60 * 60 * 1000,
        secret: tokenSecret,
      })
    : '';

  if (creds) {
    try {
      const qr = await createRazorpayUpiQrCode({
        orderId,
        customerName: name,
        customerEmail: email,
        customerPhone: phone || undefined,
      });
      const upiIntentUrl =
        qr.image_content && qr.image_content.startsWith('upi://') ? qr.image_content : undefined;
      const qrImageUrl = upiIntentUrl ? await generateQrDataUrl(upiIntentUrl) : qr.image_url;

      return Response.json(
        {
          provider: 'razorpay_qr',
          orderId,
          pollToken,
          qrId: qr.id,
          qrImageUrl,
          upiIntentUrl,
          amountInr: SERVER_PRODUCT_CONFIG.priceInr,
          currency: SERVER_PRODUCT_CONFIG.currency,
          expiresAt: qr.close_by ? new Date(qr.close_by * 1000).toISOString() : undefined,
        },
        { status: 201 }
      );
    } catch (err: unknown) {
      if (!merchantUpi) {
        return Response.json(
          {
            code: 'RAZORPAY_QR_FAILED',
            error: err instanceof Error ? err.message : 'Unable to create Razorpay UPI QR.',
          },
          { status: 502 }
        );
      }
    }
  }

  if (merchantUpi) {
    const upiIntentUrl = buildUpiPaymentUri({
      upiId: merchantUpi.upiId,
      payeeName: merchantUpi.payeeName,
      orderId,
      amountInr: SERVER_PRODUCT_CONFIG.priceInr,
    });
    const qrImageUrl = await generateQrDataUrl(upiIntentUrl);
    return Response.json(
      {
        provider: 'direct_upi_qr',
        orderId,
        pollToken,
        payeeName: merchantUpi.payeeName,
        upiId: merchantUpi.upiId,
        qrImageUrl,
        upiIntentUrl,
        amountInr: SERVER_PRODUCT_CONFIG.priceInr,
        currency: SERVER_PRODUCT_CONFIG.currency,
      },
      { status: 201 }
    );
  }

  return Response.json({ error: 'Unable to initialize UPI QR.' }, { status: 500 });
}
