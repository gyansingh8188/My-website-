import fs from 'node:fs/promises';
import path from 'node:path';
import { SAMPLE_PDF_FILENAME, generateSamplePdfBuffer } from '../../server/lib/samplePdf';
import { isValidEmail, resolveConfinedPrivateFile, sanitizeText } from '../../server/lib/security';

function resolveOptionalPdfPath(): string {
  const privateDir = path.resolve(process.cwd(), 'private_storage');
  const configured = (process.env.PRIVATE_PDF_PATH || 'private_storage/6000-english-learning-entries.pdf').trim();
  const relName = configured.startsWith('private_storage/')
    ? configured.slice('private_storage/'.length)
    : path.basename(configured);
  return resolveConfinedPrivateFile(privateDir, relName);
}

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

  const email = sanitizeText(body.email, 180).toLowerCase();
  if (!isValidEmail(email)) {
    return Response.json(
      { error: 'Please enter a valid email address to download the free sample PDF.', field: 'email' },
      { status: 400 }
    );
  }

  let fullPdfBytes: Uint8Array | null = null;
  try {
    const filePath = resolveOptionalPdfPath();
    const buf = await fs.readFile(filePath);
    fullPdfBytes = new Uint8Array(buf);
  } catch {
    fullPdfBytes = null;
  }

  try {
    const sampleBytes = await generateSamplePdfBuffer(fullPdfBytes);
    return new Response(new Uint8Array(sampleBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${SAMPLE_PDF_FILENAME}"`,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return Response.json({ error: 'Unable to prepare the sample PDF right now.' }, { status: 500 });
  }
}
