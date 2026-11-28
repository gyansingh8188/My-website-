import crypto from 'node:crypto';
import { sendEbookDeliveryEmail } from '../../server/lib/mailer';
import {
  SERVER_PRODUCT_CONFIG,
  createSignedDownloadToken,
  verifyRazorpayWebhookSignature,
} from '../../server/lib/security';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
  const tokenSecret = (process.env.DOWNLOAD_TOKEN_SECRET || '').trim();
  const signature = req.headers.get('x-razorpay-signature') || '';

  if (!webhookSecret) {
    return Response.json({ error: 'Webhook secret not configured.' }, { status: 503 });
  }

  const rawBody = await req.text();
  if (!verifyRazorpayWebhookSignature({ rawBody, signature, webhookSecret })) {
    return Response.json({ error: 'Invalid webhook signature.' }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            amount?: number;
            currency?: string;
            email?: string;
            notes?: {
              internal_order_id?: string;
              customer_name?: string;
              customer_email?: string;
            };
          };
        };
      };
    };

    const eventName = payload.event || '';
    const entity = payload.payload?.payment?.entity;

    if (
      (eventName === 'payment.captured' || eventName === 'order.paid' || eventName === 'qr_code.credited') &&
      entity?.id &&
      entity.amount === SERVER_PRODUCT_CONFIG.pricePaise &&
      entity.currency === SERVER_PRODUCT_CONFIG.currency &&
      tokenSecret
    ) {
      const orderId = entity.notes?.internal_order_id || entity.order_id || entity.id;
      const customerEmail = entity.notes?.customer_email || entity.email || '';
      const customerName = entity.notes?.customer_name || 'Reader';

      if (customerEmail) {
        const expiryHours = Math.max(1, Number(process.env.DOWNLOAD_LINK_EXPIRY_HOURS || '24'));
        const expiresAtMs = Date.now() + expiryHours * 60 * 60 * 1000;
        const token = createSignedDownloadToken({
          orderId,
          tokenId: crypto.randomBytes(12).toString('hex'),
          expiresAtMs,
          secret: tokenSecret,
        });
        const origin = (process.env.APP_URL || new URL(req.url).origin).replace(/\/+$/, '');
        await sendEbookDeliveryEmail({
          toEmail: customerEmail,
          customerName,
          orderId,
          paymentId: entity.id,
          downloadUrl: `${origin}/api/downloads/${encodeURIComponent(token)}`,
          expiresAtIso: new Date(expiresAtMs).toISOString(),
          supportEmail: (process.env.SUPPORT_EMAIL || 'gyanm775@gmail.com').trim(),
        });
      }
    }

    return Response.json({ received: true });
  } catch {
    return Response.json({ error: 'Malformed webhook payload.' }, { status: 400 });
  }
}
