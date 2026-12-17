import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { isRedHex, parseDocxBuffer } from '@/lib/docxParser';

describe('DOCX Red & Bold Answer Parser', () => {
  it('identifies red hex colors accurately while rejecting non-red colors', () => {
    expect(isRedHex('FF0000')).toBe(true);
    expect(isRedHex('#C00000')).toBe(true);
    expect(isRedHex('000000')).toBe(false);
    expect(isRedHex('1D4ED8')).toBe(false);
  });

  it('extracts questions, difficulty tags, and red+bold options cleanly', async () => {
    const xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:r><w:t>Chương 1: Khởi đầu</w:t></w:r></w:p>
          <w:p><w:r><w:t>Câu 1: [Khó] Đảng Cộng sản Việt Nam thành lập năm nào?</w:t></w:r></w:p>
          <w:p><w:r><w:t>A. 1925</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:b/><w:color w:val="FF0000"/></w:rPr><w:t>B. 1930</w:t></w:r></w:p>
          <w:p><w:r><w:t>C. 1945</w:t></w:r></w:p>
          <w:p><w:r><w:t>D. 1954</w:t></w:r></w:p>
        </w:body>
      </w:document>`;

    const zip = new JSZip();
    zip.file('word/document.xml', xml);
    const buffer = await zip.generateAsync({ type: 'uint8array' });

    const parsed = await parseDocxBuffer(buffer);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].chapter).toBe('Chương 1: Khởi đầu');
    expect(parsed[0].question).toBe('Đảng Cộng sản Việt Nam thành lập năm nào?');
    expect(parsed[0].difficulty).toBe('hard');
    expect(parsed[0].options).toEqual(['1925', '1930', '1945', '1954']);
    expect(parsed[0].correct).toBe(1);
    expect(parsed[0].confidence).toBe('red-bold');
  });

  it('parses all 160 generated textbook questions with balanced difficulties and exact chapters', async () => {
    const filePath = path.resolve(
      process.cwd(),
      'public/downloads/Bo_Cau_Hoi_Giao_Trinh_LSDCSVN_2021_160_Cau.docx'
    );
    const buffer = fs.readFileSync(filePath);
    const parsed = await parseDocxBuffer(new Uint8Array(buffer));

    expect(parsed).toHaveLength(160);
    const chapterCounts: Record<string, number> = {};
    const diffCounts = { easy: 0, medium: 0, hard: 0 };
    for (const q of parsed) {
      chapterCounts[q.chapter] = (chapterCounts[q.chapter] ?? 0) + 1;
      diffCounts[q.difficulty] += 1;
    }
    expect(Object.keys(chapterCounts)).toHaveLength(5);
    expect(
      chapterCounts['Chương Nhập môn: Đối tượng, chức năng, nhiệm vụ và phương pháp học tập']
    ).toBe(20);
    expect(
      chapterCounts['Phần Tổng hợp: Bài học kinh nghiệm và truyền thống vẻ vang của Đảng']
    ).toBe(10);
    expect(diffCounts).toEqual({ easy: 64, medium: 64, hard: 32 });

    for (const q of parsed) {
      expect(q.confidence).toBe('red-bold');
      expect(q.question).not.toMatch(/\[(Dễ|Trung bình|Khó)\]/i);
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.question.length).toBeGreaterThan(10);
      expect(q.correct).toBeGreaterThanOrEqual(0);
      expect(q.correct).toBeLessThanOrEqual(3);
    }
  });
});
