import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  ENTRY_BREAKDOWN,
  PREVIEW_PHRASAL_VERBS,
  PREVIEW_SENTENCES,
  PREVIEW_TOC,
  PREVIEW_VOCABULARY,
  PRODUCT_META,
} from './sampleData';

export const SAMPLE_PDF_FILENAME = '6000-English-Learning-Entries-Sample-Gyan-Singh.pdf';
export const MAX_SAMPLE_PAGES = 5;

export function toPdfSafeText(input: string): string {
  return input
    .replace(/₹/g, 'Rs. ')
    .replace(/→/g, '->')
    .replace(/[^\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/g, ' ');
}

function wrapLine(text: string, maxChars: number): string[] {
  const words = toPdfSafeText(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function createTruncatedSampleFromFullPdf(
  fullPdfBytes: Uint8Array,
  maxPages = MAX_SAMPLE_PAGES
): Promise<Uint8Array> {
  const sourceDoc = await PDFDocument.load(fullPdfBytes);
  const totalPages = sourceDoc.getPageCount();
  if (totalPages === 0) {
    throw new Error('Source PDF has zero pages');
  }

  // Never expose the full document — keep strictly truncated sample pages
  const safeLimit = Math.min(maxPages, totalPages <= 5 ? totalPages : Math.max(1, Math.min(maxPages, Math.floor(totalPages * 0.1))));
  const pageIndices = Array.from({ length: safeLimit }, (_, idx) => idx);

  const sampleDoc = await PDFDocument.create();
  sampleDoc.setTitle(`${PRODUCT_META.title} (Free Sample)`);
  sampleDoc.setAuthor(PRODUCT_META.author);
  sampleDoc.setSubject('Free Truncated Sample Excerpt - 6000 English Learning Entries');

  const copiedPages = await sampleDoc.copyPages(sourceDoc, pageIndices);
  const font = await sampleDoc.embedFont(StandardFonts.Helvetica);

  copiedPages.forEach((page, idx) => {
    sampleDoc.addPage(page);
    const { width } = page.getSize();
    page.drawRectangle({
      x: 0,
      y: 0,
      width,
      height: 24,
      color: rgb(0.545, 0.067, 0.302), // #8B114D
    });
    page.drawText(
      toPdfSafeText(
        `FREE SAMPLE EXCERPT (Page ${idx + 1} of ${safeLimit})  |  Full 192-Page Edition (6,000 Entries) available for Rs. ${PRODUCT_META.priceInr}`
      ),
      {
        x: 24,
        y: 8,
        size: 8.5,
        font,
        color: rgb(1, 1, 1),
      }
    );
  });

  return sampleDoc.save();
}

export async function generateBrandedFallbackSamplePdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${PRODUCT_META.title} (Free Sample)`);
  doc.setAuthor(PRODUCT_META.author);
  doc.setSubject('Curated 5-Page Free Sample Excerpt');

  const fontSans = await doc.embedFont(StandardFonts.Helvetica);
  const fontSansBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontSerif = await doc.embedFont(StandardFonts.TimesRoman);
  const fontSerifBold = await doc.embedFont(StandardFonts.TimesRomanBold);

  const magenta = rgb(0.545, 0.067, 0.302); // #8B114D
  const deepMagenta = rgb(0.408, 0.043, 0.224); // #680B39
  const softBlush = rgb(0.992, 0.973, 0.980); // #FDF8FA
  const borderPink = rgb(0.937, 0.886, 0.910); // #EFE2E8
  const ink = rgb(0.122, 0.071, 0.094); // #1F1218
  const muted = rgb(0.369, 0.290, 0.325); // #5E4A53

  const addHeaderFooter = (page: ReturnType<typeof doc.addPage>, pageNum: number, sectionLabel: string) => {
    const { width, height } = page.getSize();
    page.drawText(toPdfSafeText(`6000 ENGLISH LEARNING ENTRIES  ·  BY GYAN SINGH`), {
      x: 48,
      y: height - 38,
      size: 8.5,
      font: fontSansBold,
      color: magenta,
    });
    page.drawText(toPdfSafeText(sectionLabel), {
      x: width - 200,
      y: height - 38,
      size: 8.5,
      font: fontSans,
      color: muted,
    });
    page.drawLine({
      start: { x: 48, y: height - 48 },
      end: { x: width - 48, y: height - 48 },
      thickness: 0.75,
      color: borderPink,
    });
    page.drawLine({
      start: { x: 48, y: 42 },
      end: { x: width - 48, y: 42 },
      thickness: 0.75,
      color: borderPink,
    });
    page.drawText(
      toPdfSafeText(`Free Sample Excerpt  ·  Page ${pageNum} of 5  ·  Full 192-Page Edition (6,000 Entries) at Rs. 199`),
      {
        x: 48,
        y: 26,
        size: 8.5,
        font: fontSans,
        color: muted,
      }
    );
  };

  // PAGE 1: Cover Sample
  const p1 = doc.addPage([595.28, 841.89]);
  p1.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: deepMagenta });
  p1.drawRectangle({ x: 36, y: 36, width: 523.28, height: 769.89, borderColor: rgb(0.973, 0.788, 0.875), borderWidth: 1.5 });
  p1.drawText('FREE SAMPLE EDITION (5-PAGE EXCERPT)', {
    x: 64,
    y: 748,
    size: 10,
    font: fontSansBold,
    color: rgb(0.973, 0.788, 0.875),
  });
  p1.drawText('6000', {
    x: 64,
    y: 650,
    size: 72,
    font: fontSerifBold,
    color: rgb(1, 1, 1),
  });
  p1.drawText('English Learning Entries', {
    x: 64,
    y: 598,
    size: 32,
    font: fontSerifBold,
    color: rgb(1, 1, 1),
  });
  p1.drawText('English Learning Guide  ·  English + Hindi (Hinglish)', {
    x: 64,
    y: 562,
    size: 13,
    font: fontSans,
    color: rgb(0.988, 0.922, 0.953),
  });
  p1.drawLine({
    start: { x: 64, y: 536 },
    end: { x: 260, y: 536 },
    thickness: 2,
    color: rgb(0.973, 0.788, 0.875),
  });
  p1.drawText(
    toPdfSafeText('Master everyday vocabulary, phrasal verbs, spoken phrases, interviews, and office sentences.'),
    {
      x: 64,
      y: 500,
      size: 12,
      font: fontSans,
      color: rgb(1, 1, 1),
    }
  );

  let y1 = 430;
  for (const cat of ENTRY_BREAKDOWN) {
    p1.drawText(toPdfSafeText(`${cat.count.toLocaleString('en-IN')}  -  ${cat.label}`), {
      x: 64,
      y: y1,
      size: 12,
      font: fontSansBold,
      color: rgb(0.973, 0.788, 0.875),
    });
    y1 -= 24;
  }

  p1.drawText('Author: Gyan Singh', {
    x: 64,
    y: 165,
    size: 18,
    font: fontSerifBold,
    color: rgb(1, 1, 1),
  });
  p1.drawText('Full Digital Edition: 192 Pages  |  6,000 Entries  |  Launch Price: Rs. 199 INR', {
    x: 64,
    y: 136,
    size: 11,
    font: fontSans,
    color: rgb(0.988, 0.922, 0.953),
  });
  p1.drawText('Learn English with Confidence.', {
    x: 64,
    y: 78,
    size: 13,
    font: fontSerif,
    color: rgb(1, 1, 1),
  });

  // PAGE 2: Table of Contents
  const p2 = doc.addPage([595.28, 841.89]);
  addHeaderFooter(p2, 2, 'Sample Page · Table of Contents');
  p2.drawText('Table of Contents (Full 192-Page Guide)', {
    x: 48,
    y: 756,
    size: 22,
    font: fontSerifBold,
    color: ink,
  });
  p2.drawText('Overview of all eight structured parts inside the complete digital edition.', {
    x: 48,
    y: 734,
    size: 11,
    font: fontSans,
    color: muted,
  });

  let y2 = 690;
  for (const chapter of PREVIEW_TOC) {
    p2.drawRectangle({
      x: 48,
      y: y2 - 36,
      width: 499,
      height: 52,
      color: softBlush,
      borderColor: borderPink,
      borderWidth: 0.75,
    });
    p2.drawText(toPdfSafeText(chapter.part), {
      x: 62,
      y: y2 - 4,
      size: 10,
      font: fontSansBold,
      color: magenta,
    });
    p2.drawText(toPdfSafeText(chapter.title), {
      x: 120,
      y: y2 - 4,
      size: 11.5,
      font: fontSansBold,
      color: ink,
    });
    p2.drawText(toPdfSafeText(`${chapter.entries}  ·  ${chapter.pages}`), {
      x: 120,
      y: y2 - 22,
      size: 9.5,
      font: fontSans,
      color: muted,
    });
    y2 -= 68;
  }

  // PAGE 3: Vocabulary Sample
  const p3 = doc.addPage([595.28, 841.89]);
  addHeaderFooter(p3, 3, 'Part II · Vocabulary Sample');
  p3.drawText('Part II · Everyday Vocabulary (Sample)', {
    x: 48,
    y: 756,
    size: 22,
    font: fontSerifBold,
    color: ink,
  });
  p3.drawText('Selected entries from 3,786 English vocabulary entries with Hinglish meanings.', {
    x: 48,
    y: 734,
    size: 11,
    font: fontSans,
    color: muted,
  });

  let y3 = 692;
  for (const item of PREVIEW_VOCABULARY) {
    p3.drawRectangle({
      x: 48,
      y: y3 - 70,
      width: 499,
      height: 84,
      color: softBlush,
      borderColor: borderPink,
      borderWidth: 0.75,
    });
    p3.drawText(toPdfSafeText(`${item.word}  (${item.partOfSpeech})`), {
      x: 62,
      y: y3 - 8,
      size: 13,
      font: fontSerifBold,
      color: ink,
    });
    p3.drawText(toPdfSafeText(`Hinglish: ${item.hinglish}`), {
      x: 62,
      y: y3 - 28,
      size: 10.5,
      font: fontSansBold,
      color: magenta,
    });
    const exLines = wrapLine(`Example: "${item.example}"`, 82);
    exLines.slice(0, 2).forEach((line, idx) => {
      p3.drawText(line, {
        x: 62,
        y: y3 - 46 - idx * 14,
        size: 10,
        font: fontSans,
        color: muted,
      });
    });
    y3 -= 98;
  }

  // PAGE 4: Phrasal Verbs Sample
  const p4 = doc.addPage([595.28, 841.89]);
  addHeaderFooter(p4, 4, 'Part III · Phrasal Verbs Sample');
  p4.drawText('Part III · Essential Phrasal Verbs (Sample)', {
    x: 48,
    y: 756,
    size: 22,
    font: fontSerifBold,
    color: ink,
  });
  p4.drawText('Selected entries from 166 high-utility phrasal verbs used in speech and emails.', {
    x: 48,
    y: 734,
    size: 11,
    font: fontSans,
    color: muted,
  });

  let y4 = 690;
  for (const pv of PREVIEW_PHRASAL_VERBS) {
    p4.drawRectangle({
      x: 48,
      y: y4 - 76,
      width: 499,
      height: 90,
      color: softBlush,
      borderColor: borderPink,
      borderWidth: 0.75,
    });
    p4.drawText(toPdfSafeText(pv.expression), {
      x: 62,
      y: y4 - 10,
      size: 13.5,
      font: fontSerifBold,
      color: ink,
    });
    p4.drawText(toPdfSafeText(`Hinglish: ${pv.hinglish}`), {
      x: 62,
      y: y4 - 30,
      size: 10.5,
      font: fontSansBold,
      color: magenta,
    });
    const pvLines = wrapLine(pv.example, 84);
    pvLines.slice(0, 2).forEach((line, idx) => {
      p4.drawText(line, {
        x: 62,
        y: y4 - 50 - idx * 14,
        size: 10,
        font: fontSans,
        color: muted,
      });
    });
    y4 -= 106;
  }

  // PAGE 5: Ready-to-Use Sentences + Unlock CTA
  const p5 = doc.addPage([595.28, 841.89]);
  addHeaderFooter(p5, 5, 'Parts V–VIII · Sentences Sample');
  p5.drawText('Ready-to-Use Sentences (Sample)', {
    x: 48,
    y: 756,
    size: 22,
    font: fontSerifBold,
    color: ink,
  });
  p5.drawText('Selected practical sentences from 1,381 ready-to-use everyday, interview & office lines.', {
    x: 48,
    y: 734,
    size: 11,
    font: fontSans,
    color: muted,
  });

  let y5 = 690;
  for (const s of PREVIEW_SENTENCES) {
    p5.drawRectangle({
      x: 48,
      y: y5 - 76,
      width: 499,
      height: 90,
      color: softBlush,
      borderColor: borderPink,
      borderWidth: 0.75,
    });
    p5.drawText(toPdfSafeText(s.context.toUpperCase()), {
      x: 62,
      y: y5 - 8,
      size: 8.5,
      font: fontSansBold,
      color: magenta,
    });
    const enLines = wrapLine(s.english, 78);
    enLines.slice(0, 2).forEach((line, idx) => {
      p5.drawText(line, {
        x: 62,
        y: y5 - 24 - idx * 13,
        size: 10.5,
        font: fontSansBold,
        color: ink,
      });
    });
    const hiLines = wrapLine(s.hinglish, 84);
    hiLines.slice(0, 2).forEach((line, idx) => {
      p5.drawText(line, {
        x: 62,
        y: y5 - 52 - idx * 12,
        size: 9.5,
        font: fontSans,
        color: muted,
      });
    });
    y5 -= 104;
  }

  p5.drawRectangle({
    x: 48,
    y: 66,
    width: 499,
    height: 76,
    color: magenta,
  });
  p5.drawText('Unlock All 192 Pages & 6,000 Learning Entries for Rs. 199 Only', {
    x: 64,
    y: 114,
    size: 14,
    font: fontSerifBold,
    color: rgb(1, 1, 1),
  });
  p5.drawText('Includes 3,786 Words  ·  166 Phrasal Verbs  ·  667 Phrases  ·  1,381 Sentences  ·  Instant PDF Delivery', {
    x: 64,
    y: 90,
    size: 9.5,
    font: fontSans,
    color: rgb(0.988, 0.922, 0.953),
  });

  return doc.save();
}

export async function generateSamplePdfBuffer(fullPdfBytes?: Uint8Array | null): Promise<Uint8Array> {
  if (fullPdfBytes && fullPdfBytes.byteLength > 0) {
    try {
      return await createTruncatedSampleFromFullPdf(fullPdfBytes, MAX_SAMPLE_PAGES);
    } catch {
      // Fallback to curated sample PDF if source file is temporarily unreadable
    }
  }
  return generateBrandedFallbackSamplePdf();
}
