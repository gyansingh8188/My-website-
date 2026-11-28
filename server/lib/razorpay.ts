import QRCode from 'qrcode';
import { SERVER_PRODUCT_CONFIG, isValidUpiId, normalizeUpiId } from './security';

export interface RazorpayCreatedOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export interface RazorpayPaymentDetails {
  id: string;
  order_id?: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
  email?: string;
  contact?: string;
  acquirer_data?: {
    rrn?: string;
    upi_transaction_id?: string;
  };
}

export interface RazorpayCreatedUpiQr {
  id: string;
  entity: string;
  name: string;
  usage: string;
  type: string;
  image_url: string;
  image_content?: string;
  payment_amount: number;
  status: string;
  close_by?: number;
}

export interface MerchantUpiConfig {
  upiId: string;
  payeeName: string;
}

export function getRazorpayCredentials(): { keyId: string; keySecret: string } | null {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
}

export function getMerchantUpiConfig(): MerchantUpiConfig | null {
  const upiId = normalizeUpiId(process.env.MERCHANT_UPI_ID || '');
  if (!upiId || !isValidUpiId(upiId)) return null;
  const payeeName = (process.env.MERCHANT_UPI_NAME || SERVER_PRODUCT_CONFIG.author).trim();
  return { upiId, payeeName };
}

function buildAuthHeader(keyId: string, keySecret: string): string {
  const token = Buffer.from(`${keyId}:${keySecret}`, 'utf8').toString('base64');
  return `Basic ${token}`;
}

export async function generateQrDataUrl(content: string): Promise<string> {
  return QRCode.toDataURL(content, {
    width: 280,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#1F1218',
      light: '#FFFFFF',
    },
  });
}

export async function createRazorpayOrder(params: {
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
}): Promise<RazorpayCreatedOrder> {
  const creds = getRazorpayCredentials();
  if (!creds) {
    throw new Error('RAZORPAY_NOT_CONFIGURED');
  }

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: buildAuthHeader(creds.keyId, creds.keySecret),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: SERVER_PRODUCT_CONFIG.pricePaise,
      currency: SERVER_PRODUCT_CONFIG.currency,
      receipt: params.orderId,
      notes: {
        product: SERVER_PRODUCT_CONFIG.title,
        author: SERVER_PRODUCT_CONFIG.author,
        internal_order_id: params.orderId,
        customer_name: params.customerName,
        customer_email: params.customerEmail,
        customer_phone: params.customerPhone || '',
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Razorpay order creation failed (${response.status}): ${errorText.slice(0, 240)}`);
  }

  const data = (await response.json()) as RazorpayCreatedOrder;
  if (!data?.id || data.amount !== SERVER_PRODUCT_CONFIG.pricePaise || data.currency !== 'INR') {
    throw new Error('Unexpected Razorpay order payload');
  }
  return data;
}

export async function createRazorpayUpiQrCode(params: {
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
}): Promise<RazorpayCreatedUpiQr> {
  const creds = getRazorpayCredentials();
  if (!creds) {
    throw new Error('RAZORPAY_NOT_CONFIGURED');
  }

  const closeByUnix = Math.floor(Date.now() / 1000) + 30 * 60; // 30 minutes single-use QR expiry
  const response = await fetch('https://api.razorpay.com/v1/payments/qr_codes', {
    method: 'POST',
    headers: {
      Authorization: buildAuthHeader(creds.keyId, creds.keySecret),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      type: 'upi_qr',
      name: SERVER_PRODUCT_CONFIG.title,
      usage: 'single_use',
      fixed_amount: true,
      payment_amount: SERVER_PRODUCT_CONFIG.pricePaise,
      description: `Order ${params.orderId} - ${SERVER_PRODUCT_CONFIG.title}`,
      close_by: closeByUnix,
      notes: {
        internal_order_id: params.orderId,
        customer_name: params.customerName,
        customer_email: params.customerEmail,
        customer_phone: params.customerPhone || '',
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(`Razorpay UPI QR creation failed (${response.status}): ${errorText.slice(0, 240)}`);
  }

  const data = (await response.json()) as RazorpayCreatedUpiQr;
  if (!data?.id || !data.image_url) {
    throw new Error('Unexpected Razorpay UPI QR payload');
  }
  return data;
}

export async function fetchRazorpayQrPayments(qrId: string): Promise<RazorpayPaymentDetails[]> {
  const creds = getRazorpayCredentials();
  if (!creds || !qrId) return [];

  const safeQrId = encodeURIComponent(qrId);
  const response = await fetch(`https://api.razorpay.com/v1/payments/qr_codes/${safeQrId}/payments`, {
    method: 'GET',
    headers: {
      Authorization: buildAuthHeader(creds.keyId, creds.keySecret),
    },
  });

  if (!response.ok) {
    return [];
  }

  const data = (await response.json()) as { items?: RazorpayPaymentDetails[] };
  return Array.isArray(data.items) ? data.items : [];
}

export async function fetchRazorpayPayment(paymentId: string): Promise<RazorpayPaymentDetails | null> {
  const creds = getRazorpayCredentials();
  if (!creds) return null;

  const safePaymentId = encodeURIComponent(paymentId);
  const response = await fetch(`https://api.razorpay.com/v1/payments/${safePaymentId}`, {
    method: 'GET',
    headers: {
      Authorization: buildAuthHeader(creds.keyId, creds.keySecret),
    },
  });

  if (!response.ok) {
    return null;
  }

  return (await response.json()) as RazorpayPaymentDetails;
}
