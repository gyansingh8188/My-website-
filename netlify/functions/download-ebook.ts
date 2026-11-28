import fs from 'node:fs/promises';
import path from 'node:path';
import {
  SERVER_PRODUCT_CONFIG,
  resolveConfinedPrivateFile,
  verifySignedDownloadToken,
} from '../../server/lib/security';

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'GET') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  const tokenSecret = (process.env.DOWNLOAD_TOKEN_SECRET || '').trim();
  if (!tokenSecret) {
    return Response.json({ error: 'Download verification key not configured.' }, { status: 503 });
  }

  const url = new URL(req.url);
  const token = (url.searchParams.get('token') || '').trim();
  const verification = verifySignedDownloadToken({ token, secret: tokenSecret });

  if (!verification.valid) {
    return Response.json({ error: verification.reason }, { status: 403 });
  }

  const privateDir = path.resolve(process.cwd(), 'private_storage');
  const configured = (process.env.PRIVATE_PDF_PATH || 'private_storage/6000-english-learning-entries.pdf').trim();
  const relName = configured.startsWith('private_storage/')
    ? configured.slice('private_storage/'.length)
    : path.basename(configured);

  try {
    const filePath = resolveConfinedPrivateFile(privateDir, relName);
    const buffer = await fs.readFile(filePath);
    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${SERVER_PRODUCT_CONFIG.downloadFilename}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  } catch {
    return Response.json(
      {
        error:
          'Your order is verified, but the private E-book file is not available in private_storage yet. Contact support with your Order ID.',
      },
      { status: 503 }
    );
  }
}
