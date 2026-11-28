import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument } from 'pdf-lib';
import {
  MAX_SAMPLE_PAGES,
  createTruncatedSampleFromFullPdf,
  generateBrandedFallbackSamplePdf,
  generateSamplePdfBuffer,
  toPdfSafeText,
} from './samplePdf';

test('generateBrandedFallbackSamplePdf produces a valid 5-page PDF', async () => {
  const bytes = await generateBrandedFallbackSamplePdf();
  const header = Buffer.from(bytes.slice(0, 5)).toString('ascii');
  assert.equal(header, '%PDF-');

  const parsed = await PDFDocument.load(bytes);
  assert.equal(parsed.getPageCount(), 5);
});

test('createTruncatedSampleFromFullPdf strictly truncates large PDFs to sample limit', async () => {
  const fullDoc = await PDFDocument.create();
  for (let i = 0; i < 60; i++) {
    fullDoc.addPage([400, 600]);
  }
  const fullBytes = await fullDoc.save();

  const sampleBytes = await createTruncatedSampleFromFullPdf(fullBytes, MAX_SAMPLE_PAGES);
  const sampleDoc = await PDFDocument.load(sampleBytes);
  assert.equal(sampleDoc.getPageCount(), MAX_SAMPLE_PAGES);
});

test('generateSamplePdfBuffer falls back cleanly when full PDF bytes are absent', async () => {
  const bytes = await generateSamplePdfBuffer(null);
  const doc = await PDFDocument.load(bytes);
  assert.equal(doc.getPageCount(), 5);
});

test('toPdfSafeText replaces non-WinAnsi rupee glyph cleanly', () => {
  assert.equal(toPdfSafeText('Launch Price: ₹199'), 'Launch Price: Rs. 199');
});
