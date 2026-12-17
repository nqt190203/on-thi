import JSZip from 'jszip';
import { stripStudyNotes } from '@/lib/questionSanitizer';
import type { Difficulty } from '@/types/quiz';

export interface ParsedDocxQuestion {
  chapter: string;
  section: string;
  question: string;
  options: [string, string, string, string];
  correct: number;
  difficulty: Difficulty;
  confidence: 'red-bold' | 'red-only' | 'bold-only' | 'fallback';
}

interface StyledParagraph {
  text: string;
  hasRedBold: boolean;
  hasRed: boolean;
  hasBold: boolean;
  segments: Array<{ text: string; isRed: boolean; isBold: boolean }>;
}

export function isRedHex(hex: string): boolean {
  const clean = hex.replace('#', '').trim().toUpperCase();
  if (!/^[0-9A-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return r >= 140 && r > g * 1.6 && r > b * 1.6;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

export function parseDocumentXmlParagraphs(xml: string): StyledParagraph[] {
  const paragraphs: StyledParagraph[] = [];
  const pRegex = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
  let pMatch: RegExpExecArray | null;

  while ((pMatch = pRegex.exec(xml)) !== null) {
    const pBody = pMatch[1];
    const rRegex = /<w:r\b[^>]*>([\s\S]*?)<\/w:r>/g;
    let rMatch: RegExpExecArray | null;
    const segments: StyledParagraph['segments'] = [];

    while ((rMatch = rRegex.exec(pBody)) !== null) {
      const rBody = rMatch[1];
      const rPrMatch = /<w:rPr\b[^>]*>([\s\S]*?)<\/w:rPr>/.exec(rBody);
      const rPr = rPrMatch ? rPrMatch[1] : '';

      const isBold =
        /<w:b\b(?![^>]*w:val=["']?(?:0|false)["']?)[^>]*\/?>/i.test(rPr);
      const colorMatch = /<w:color\b[^>]*w:val=["']?([0-9A-Fa-f]{6})["']?/i.exec(rPr);
      const isRed = colorMatch ? isRedHex(colorMatch[1]) : false;

      const tMatches = [...rBody.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/g)];
      const runText = tMatches.map((m) => decodeXmlEntities(m[1])).join('');
      if (runText) {
        segments.push({ text: runText, isRed, isBold });
      }
    }

    const fullText = segments.map((s) => s.text).join('').replace(/\s+/g, ' ').trim();
    if (!fullText) continue;

    paragraphs.push({
      text: fullText,
      hasRedBold: segments.some((s) => s.isRed && s.isBold),
      hasRed: segments.some((s) => s.isRed),
      hasBold: segments.some((s) => s.isBold),
      segments,
    });
  }

  return paragraphs;
}

function extractDifficultyAndCleanQuestion(rawQuestion: string): {
  question: string;
  difficulty: Difficulty;
} {
  let text = rawQuestion.trim();
  let difficulty: Difficulty = 'medium';

  const tagRegex =
    /(?:^|\s)[\[(]\s*(Dễ|Easy|Trung\s*bình|TB|Medium|Khó|Hard)\s*[\])](?=\s|$|[.,;:?!])/gi;

  const matches = [...text.matchAll(tagRegex)];
  if (matches.length > 0) {
    const rawTag = matches[0][1].toLowerCase().replace(/\s+/g, ' ').trim();
    if (rawTag === 'dễ' || rawTag === 'easy') difficulty = 'easy';
    else if (rawTag === 'khó' || rawTag === 'hard') difficulty = 'hard';
    else difficulty = 'medium';

    text = text.replace(tagRegex, ' ').replace(/\s{2,}/g, ' ').trim();
  }

  return {
    question: stripStudyNotes(text),
    difficulty,
  };
}

export function extractQuestionsFromParagraphs(
  paragraphs: StyledParagraph[],
  defaultChapter = 'Nội dung nhập từ DOCX'
): ParsedDocxQuestion[] {
  const results: ParsedDocxQuestion[] = [];
  let currentChapter = defaultChapter;
  let currentQ: {
    question: string;
    options: Array<{ text: string; isRedBold: boolean; isRed: boolean; isBold: boolean }>;
  } | null = null;

  const flush = () => {
    if (!currentQ || currentQ.options.length !== 4) return;
    let correctIdx = currentQ.options.findIndex((o) => o.isRedBold);
    let confidence: ParsedDocxQuestion['confidence'] = 'red-bold';

    if (correctIdx === -1) {
      correctIdx = currentQ.options.findIndex((o) => o.isRed);
      confidence = 'red-only';
    }
    if (correctIdx === -1) {
      correctIdx = currentQ.options.findIndex((o) => o.isBold);
      confidence = 'bold-only';
    }
    if (correctIdx === -1) {
      correctIdx = 0;
      confidence = 'fallback';
    }

    const cleanedQ = extractDifficultyAndCleanQuestion(currentQ.question);

    results.push({
      chapter: currentChapter,
      section: 'Import DOCX',
      question: cleanedQ.question,
      options: currentQ.options.map((o) => o.text) as [string, string, string, string],
      correct: correctIdx,
      difficulty: cleanedQ.difficulty,
      confidence,
    });
  };

  for (const p of paragraphs) {
    if (/^(chương|phần)\s+/i.test(p.text) && p.text.length < 120) {
      flush();
      currentQ = null;
      currentChapter = p.text;
      continue;
    }

    const qStart = /^(?:câu\s*\d+|bài\s*\d+|\d+)[\s.:)\-]+(.+)/i.exec(p.text);
    const optStart = /^([A-D])[\s.:)\-]+(.+)/i.exec(p.text);

    if (optStart && currentQ && currentQ.options.length < 4) {
      currentQ.options.push({
        text: optStart[2].trim(),
        isRedBold: p.hasRedBold,
        isRed: p.hasRed,
        isBold: p.hasBold,
      });
    } else if (qStart) {
      flush();
      currentQ = {
        question: qStart[1].trim(),
        options: [],
      };
    } else if (currentQ && currentQ.options.length === 0) {
      currentQ.question = `${currentQ.question} ${p.text}`.trim();
    }
  }

  flush();
  return results;
}

export async function parseDocxBuffer(
  buffer: ArrayBuffer | Uint8Array,
  defaultChapter?: string
): Promise<ParsedDocxQuestion[]> {
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file('word/document.xml');
  if (!docFile) {
    throw new Error('Không tìm thấy word/document.xml trong tệp .docx');
  }
  const xml = await docFile.async('string');
  const paragraphs = parseDocumentXmlParagraphs(xml);
  return extractQuestionsFromParagraphs(paragraphs, defaultChapter);
}
