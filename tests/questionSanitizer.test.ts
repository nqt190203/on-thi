import { describe, expect, it } from 'vitest';
import { getFallbackQuestions } from '@/lib/catalog';
import { getPresetMinutes } from '@/components/exam/ExamSetupPanel';
import { stripStudyNotes } from '@/lib/questionSanitizer';

describe('Question sanitizer & preset time mappings', () => {
  it('strips self-study timeline/date notes from Question 72 style stems', () => {
    const raw =
      'Hãy sắp xếp các sự kiện sau theo thứ tự xuất hiện: Nguyễn Ái Quốc đọc bản Sơ thảo lần thứ nhất những luận cương về vấn đề dân tộc và vấn đề thuộc địa của V.I. Lênin (1), (T7/1920) gửi tới Hội nghị Vécxây bản Yêu sách của nhân dân An Nam (2) (18/6/1919) , thành lập Phân bộ Pháp của Quốc tế Cộng sản - tức là Đảng Cộng sản Pháp (3), (ngay sau T12/1920) bỏ phiếu tán thành Quốc tế III (4). (T12/1920)';

    const cleaned = stripStudyNotes(raw);
    expect(cleaned).not.toContain('(T7/1920)');
    expect(cleaned).not.toContain('(18/6/1919)');
    expect(cleaned).not.toContain('(ngay sau T12/1920)');
    expect(cleaned).not.toContain('(T12/1920)');
    expect(cleaned).toContain('(1), gửi tới Hội nghị Vécxây');
    expect(cleaned).toContain('(2), thành lập Phân bộ Pháp');
    expect(cleaned).toContain('(3), bỏ phiếu tán thành Quốc tế III (4).');
  });

  it('preserves legitimate dates inside normal question stems', () => {
    const normal = 'Đại hội đại biểu toàn quốc lần thứ VI của Đảng diễn ra vào tháng mấy (12-1986)?';
    expect(stripStudyNotes(normal)).toBe(normal);
  });

  it('ensures no fallback question contains self-study T-month/year annotations', () => {
    const bank = getFallbackQuestions();
    for (const q of bank) {
      expect(q.question).not.toMatch(/\((?:ngay sau\s+T\d+|T\d{1,2}\/\d{4})\)/i);
    }
  });

  it('maps question counts to exact configured time limits', () => {
    expect(getPresetMinutes(10)).toBe(5);
    expect(getPresetMinutes(20)).toBe(10);
    expect(getPresetMinutes(30)).toBe(15);
    expect(getPresetMinutes(50)).toBe(60);
  });
});
