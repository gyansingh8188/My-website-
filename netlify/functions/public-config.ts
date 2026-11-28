import { getMerchantUpiConfig, getRazorpayCredentials } from '../../server/lib/razorpay';
import { SERVER_PRODUCT_CONFIG } from '../../server/lib/security';

export default async function handler(): Promise<Response> {
  const creds = getRazorpayCredentials();
  const merchantUpi = getMerchantUpiConfig();
  return Response.json(
    {
      productTitle: SERVER_PRODUCT_CONFIG.title,
      author: SERVER_PRODUCT_CONFIG.author,
      priceInr: SERVER_PRODUCT_CONFIG.priceInr,
      currency: SERVER_PRODUCT_CONFIG.currency,
      isRazorpayConfigured: Boolean(creds),
      isMerchantUpiConfigured: Boolean(merchantUpi),
      upiQrAvailable: Boolean(creds || merchantUpi),
      upiProviderMode: creds ? 'razorpay' : merchantUpi ? 'direct_upi' : 'unconfigured',
      razorpayMode: creds?.keyId.startsWith('rzp_live_') ? 'live' : creds ? 'test' : 'unconfigured',
      supportEmail: (process.env.SUPPORT_EMAIL || 'gyanm775@gmail.com').trim(),
      supportWhatsAppNumber: (process.env.SUPPORT_WHATSAPP_NUMBER || '918052593075').trim(),
      gaMeasurementId: (process.env.VITE_GA_MEASUREMENT_ID || '').trim(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
