import { describe, expect, it } from 'vitest';
import {
  DIFF_LABELS,
  buildExamQuestions,
  filterQuestionBank,
  gradeExam,
} from '@/lib/examEngine';
import { getFallbackCatalogItem, getFallbackQuestions } from '@/lib/catalog';

describe('Exam Engine & 325-question seed integrity', () => {
  const bank = getFallbackQuestions();

  it('contains all 325 valid History questions without gaps', () => {
    expect(bank).toHaveLength(325);
    const catalog = getFallbackCatalogItem();
    expect(catalog.question_count).toBe(325);
    expect(catalog.quiz_count).toBe(1);
    expect(bank.filter((q) => q.difficulty === 'easy')).toHaveLength(68);
    expect(bank.filter((q) => q.difficulty === 'medium')).toHaveLength(184);
    expect(bank.filter((q) => q.difficulty === 'hard')).toHaveLength(73);
    expect(catalog.chapters).toHaveLength(5);
  });

  it('builds 50 balanced progressive questions and preserves right option after shuffle', () => {
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const exam = buildExamQuestions(
      bank,
      { requestedCount: 50, orderMode: 'progressive', preset: 'balanced', shuffleOptions: true },
      rng
    );

    expect(exam).toHaveLength(50);
    expect(exam.filter((q) => q.difficulty === 'easy')).toHaveLength(20);
    expect(exam.filter((q) => q.difficulty === 'medium')).toHaveLength(20);
    expect(exam.filter((q) => q.difficulty === 'hard')).toHaveLength(10);

    for (let i = 1; i < exam.length; i++) {
      expect(DIFF_LABELS[exam[i - 1].difficulty].order).toBeLessThanOrEqual(
        DIFF_LABELS[exam[i].difficulty].order
      );
    }

    for (const q of exam) {
      expect(q.displayOptions[q.displayCorrect]).toBe(q.options[q.correct ?? 0]);
    }
  });

  it('grades exam and produces accurate score10 and breakdown stats', () => {
    const exam = buildExamQuestions(bank, { requestedCount: 10, shuffleOptions: false });
    const answers = exam.map((q, idx) => (idx < 8 ? q.displayCorrect : null));
    const res = gradeExam(exam, answers, 3600, 3000);

    expect(res.correctCount).toBe(8);
    expect(res.wrongCount).toBe(2);
    expect(res.score10).toBe('8.00');
    expect(res.percent).toBe(80);
    expect(res.usedMin).toBe(10);
    expect(res.usedSec).toBe(0);
  });

  it('filters question bank by keyword, chapter, and difficulty', () => {
    const filtered = filterQuestionBank(bank, {
      keyword: 'Hồ Chí Minh',
      chapter: 'Chương Nhập môn',
      difficulty: 'easy',
    });
    expect(filtered.length).toBeGreaterThan(0);
    for (const q of filtered) {
      expect(q.chapter).toBe('Chương Nhập môn');
      expect(q.difficulty).toBe('easy');
    }
  });

  it('supports all_random preset across filtered chapters', () => {
    const exam = buildExamQuestions(bank, {
      selectedChapters: ['Chương Nhập môn'],
      requestedCount: 20,
      orderMode: 'shuffle',
      preset: 'all_random',
      shuffleOptions: true,
    });
    expect(exam).toHaveLength(20);
    for (const q of exam) {
      expect(q.chapter).toBe('Chương Nhập môn');
      expect(q.displayOptions[q.displayCorrect]).toBe(q.options[q.correct ?? 0]);
    }
  });

  it('uses weighted blended ratios for easy, medium, and hard presets and backfills intelligently', () => {
    const easyExam = buildExamQuestions(bank, { requestedCount: 20, preset: 'only_easy' });
    expect(easyExam).toHaveLength(20);
    expect(easyExam.filter((q) => q.difficulty === 'easy')).toHaveLength(12);
    expect(easyExam.filter((q) => q.difficulty === 'medium')).toHaveLength(6);
    expect(easyExam.filter((q) => q.difficulty === 'hard')).toHaveLength(2);

    const medExam = buildExamQuestions(bank, { requestedCount: 20, preset: 'only_medium' });
    expect(medExam).toHaveLength(20);
    expect(medExam.filter((q) => q.difficulty === 'easy')).toHaveLength(4);
    expect(medExam.filter((q) => q.difficulty === 'medium')).toHaveLength(10);
    expect(medExam.filter((q) => q.difficulty === 'hard')).toHaveLength(6);

    const hardExam = buildExamQuestions(bank, { requestedCount: 20, preset: 'only_hard' });
    expect(hardExam).toHaveLength(20);
    expect(hardExam.filter((q) => q.difficulty === 'easy')).toHaveLength(2);
    expect(hardExam.filter((q) => q.difficulty === 'medium')).toHaveLength(7);
    expect(hardExam.filter((q) => q.difficulty === 'hard')).toHaveLength(11);

    // Backfill test when hardPool < nH (chapter has fewer hard questions than 55%)
    const scarceBank = bank.filter((q) => q.chapter === 'Chương Nhập môn');
    const scarceHard = scarceBank.filter((q) => q.difficulty === 'hard').length;
    const scarceResult = buildExamQuestions(scarceBank, { requestedCount: 30, preset: 'only_hard' });
    expect(scarceResult).toHaveLength(30);
    expect(scarceResult.filter((q) => q.difficulty === 'hard')).toHaveLength(scarceHard);
  });
});
