import nodemailer from 'nodemailer';
import { SERVER_PRODUCT_CONFIG } from './security';

export interface EmailSendResult {
  sent: boolean;
  reason?: string;
}

function createTransporter() {
  const host = (process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT || '587');
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const secure = (process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export async function sendEbookDeliveryEmail(params: {
  toEmail: string;
  customerName: string;
  orderId: string;
  paymentId: string;
  downloadUrl: string;
  expiresAtIso: string;
  supportEmail: string;
}): Promise<EmailSendResult> {
  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'SMTP email service not yet configured on server.' };
  }

  const from = (process.env.EMAIL_FROM || '').trim() || `Gyan Singh <${params.supportEmail}>`;
  const expiryFormatted = new Date(params.expiresAtIso).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  });

  const safeName = escapeHtml(params.customerName);
  const safeOrderId = escapeHtml(params.orderId);
  const safePaymentId = escapeHtml(params.paymentId);
  const safeUrl = escapeHtml(params.downloadUrl);
  const safeSupport = escapeHtml(params.supportEmail);

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1F1218; max-width: 600px; margin: 0 auto; padding: 24px; background: #FDF8FA;">
    <div style="background: #FFFFFF; border: 1px solid #EFE2E8; border-radius: 12px; padding: 32px;">
      <p style="margin: 0 0 8px; font-size: 13px; color: #8B114D; font-weight: 600;">6000 English Learning Entries · By Gyan Singh</p>
      <h1 style="margin: 0 0 16px; font-size: 24px; color: #1F1218;">Your E-book is ready to download</h1>
      <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.6; color: #5E4A53;">
        Hello ${safeName},<br/><br/>
        Thank you for purchasing <strong>${SERVER_PRODUCT_CONFIG.title}</strong> (192-page Digital PDF, English + Hinglish). Your payment of <strong>₹${SERVER_PRODUCT_CONFIG.priceInr} INR</strong> has been verified.
      </p>
      <div style="margin: 24px 0;">
        <a href="${safeUrl}" style="display: inline-block; background: #8B114D; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 15px; padding: 14px 26px; border-radius: 8px;">
          Download Your PDF E-book
        </a>
      </div>
      <div style="background: #FDF8FA; border: 1px solid #EFE2E8; border-radius: 8px; padding: 16px; font-size: 13px; color: #5E4A53; line-height: 1.7;">
        <div><strong>Order ID:</strong> ${safeOrderId}</div>
        <div><strong>Payment ID:</strong> ${safePaymentId}</div>
        <div><strong>Amount Paid:</strong> ₹${SERVER_PRODUCT_CONFIG.priceInr} INR</div>
        <div><strong>Link Valid Until:</strong> ${escapeHtml(expiryFormatted)} IST</div>
      </div>
      <p style="margin: 20px 0 0; font-size: 13px; line-height: 1.6; color: #5E4A53;">
        Please save the PDF to your phone, tablet, or computer for offline lifetime access. This file is licensed for your personal use only.<br/><br/>
        Need help? Reply to this email or contact <a href="mailto:${safeSupport}" style="color: #8B114D;">${safeSupport}</a> with your Order ID.
      </p>
    </div>
    <p style="text-align: center; font-size: 12px; color: #8A737E; margin-top: 16px;">
      Learn English with Confidence. · © 2026 Gyan Singh
    </p>
  </div>`;

  const text = [
    `Hello ${params.customerName},`,
    '',
    `Thank you for purchasing "${SERVER_PRODUCT_CONFIG.title}" by Gyan Singh.`,
    `Order ID: ${params.orderId}`,
    `Payment ID: ${params.paymentId}`,
    `Amount Paid: ₹${SERVER_PRODUCT_CONFIG.priceInr} INR`,
    '',
    `Download your 192-page PDF E-book here (valid until ${expiryFormatted} IST):`,
    params.downloadUrl,
    '',
    `If you face any difficulty downloading your PDF, reply to ${params.supportEmail} with your Order ID.`,
    '',
    'Learn English with Confidence.',
    '© 2026 Gyan Singh',
  ].join('\n');

  try {
    await transporter.sendMail({
      from,
      to: params.toEmail,
      subject: `Your E-book Download Link – 6000 English Learning Entries (${params.orderId})`,
      text,
      html,
    });
    return { sent: true };
  } catch (err: unknown) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Failed to send email',
    };
  }
}

export async function sendSupportNotificationEmail(params: {
  ticketId: string;
  name: string;
  email: string;
  orderId?: string;
  message: string;
  supportEmail: string;
}): Promise<EmailSendResult> {
  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'SMTP not configured' };
  }
  const from = (process.env.EMAIL_FROM || '').trim() || `Support Form <${params.supportEmail}>`;
  try {
    await transporter.sendMail({
      from,
      to: params.supportEmail,
      replyTo: params.email,
      subject: `[Support ${params.ticketId}] Message from ${params.name}`,
      text: [
        `Ticket ID: ${params.ticketId}`,
        `Name: ${params.name}`,
        `Email: ${params.email}`,
        `Order/Payment ID: ${params.orderId || 'Not provided'}`,
        '',
        'Message:',
        params.message,
      ].join('\n'),
    });
    return { sent: true };
  } catch (err: unknown) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Failed to send notification',
    };
  }
}

export async function sendUpiPendingAdminAlertEmail(params: {
  orderId: string;
  utr: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  supportEmail: string;
  adminUrl: string;
}): Promise<EmailSendResult> {
  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'SMTP not configured' };
  }
  const from = (process.env.EMAIL_FROM || '').trim() || `Order Alert <${params.supportEmail}>`;
  try {
    await transporter.sendMail({
      from,
      to: params.supportEmail,
      replyTo: params.customerEmail,
      subject: `[UPI Payment Pending Verification] ${params.orderId} · UTR ${params.utr}`,
      text: [
        'A customer submitted a UPI QR payment UTR for verification:',
        '',
        `Order ID: ${params.orderId}`,
        `Amount: ₹${SERVER_PRODUCT_CONFIG.priceInr} INR`,
        `UPI Ref / UTR: ${params.utr}`,
        `Customer Name: ${params.customerName}`,
        `Customer Email: ${params.customerEmail}`,
        `Customer Phone: ${params.customerPhone || 'Not provided'}`,
        '',
        'Verify this UTR in your UPI app / bank statement, then approve and send the PDF download link in your Admin Panel:',
        params.adminUrl,
      ].join('\n'),
    });
    return { sent: true };
  } catch (err: unknown) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : 'Failed to send UPI alert',
    };
  }
}

