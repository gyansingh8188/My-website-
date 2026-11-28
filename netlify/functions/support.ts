import { sendSupportNotificationEmail } from '../../server/lib/mailer';
import { generateTicketId, isValidEmail, sanitizeText } from '../../server/lib/security';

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
  const orderId = sanitizeText(body.orderId, 64);
  const message = sanitizeText(body.message, 2000);

  if (name.length < 2) {
    return Response.json({ error: 'Please enter your name.', field: 'name' }, { status: 400 });
  }
  if (!isValidEmail(email)) {
    return Response.json({ error: 'Please enter a valid email address.', field: 'email' }, { status: 400 });
  }
  if (message.length < 10) {
    return Response.json({ error: 'Please write at least 10 characters describing your inquiry.', field: 'message' }, { status: 400 });
  }

  const ticketId = generateTicketId();
  const supportEmail = (process.env.SUPPORT_EMAIL || 'gyanm775@gmail.com').trim();
  await sendSupportNotificationEmail({
    ticketId,
    name,
    email,
    orderId: orderId || undefined,
    message,
    supportEmail,
  });

  return Response.json(
    {
      ticketId,
      message: `Thank you, ${name}. Your support request (${ticketId}) has been received and we will respond to ${email}.`,
    },
    { status: 201 }
  );
}
