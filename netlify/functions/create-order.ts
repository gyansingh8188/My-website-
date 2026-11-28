import { createRazorpayOrder, getRazorpayCredentials } from '../../server/lib/razorpay';
import {
  SERVER_PRODUCT_CONFIG,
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
  if (!creds) {
    return Response.json(
      {
        code: 'PAYMENT_GATEWAY_NOT_CONFIGURED',
        error: 'Razorpay credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) must be set in Netlify Environment Variables.',
      },
      { status: 503 }
    );
  }

  try {
    const orderId = generateOrderId();
    const rzpOrder = await createRazorpayOrder({
      orderId,
      customerName: name,
      customerEmail: email,
      customerPhone: phone || undefined,
    });

    return Response.json(
      {
        orderId,
        razorpayOrderId: rzpOrder.id,
        amount: SERVER_PRODUCT_CONFIG.pricePaise,
        currency: SERVER_PRODUCT_CONFIG.currency,
        keyId: creds.keyId,
        mode: creds.keyId.startsWith('rzp_live_') ? 'live' : 'test',
        productName: SERVER_PRODUCT_CONFIG.title,
        customer: { name, email, phone },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    return Response.json(
      {
        code: 'RAZORPAY_ORDER_FAILED',
        error: err instanceof Error ? err.message : 'Unable to create Razorpay order.',
      },
      { status: 502 }
    );
  }
}
