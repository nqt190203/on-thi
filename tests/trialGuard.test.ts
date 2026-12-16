import { describe, expect, it } from 'vitest';
import { getFallbackQuestions } from '@/lib/catalog';
import { clampTrialCount, gradeTrialAnswers, sanitizeTrialQuestions } from '@/lib/trialGuard';

describe('Guest Trial Security Guard', () => {
  const bank = getFallbackQuestions();

  it('clamps guest trial size strictly between 5 and 10 questions', () => {
    expect(clampTrialCount(1)).toBe(5);
    expect(clampTrialCount(7)).toBe(7);
    expect(clampTrialCount(50)).toBe(10);
  });

  it('strips correct answer key from guest trial payload', () => {
    const trial = sanitizeTrialQuestions(bank, 10);
    expect(trial).toHaveLength(10);
    for (const q of trial) {
      expect('correct' in q).toBe(false);
      expect(q.options).toHaveLength(4);
    }
  });

  it('grades at most 10 items and returns summary only without per-question answers', () => {
    const sample = bank.slice(0, 12);
    const submissions = sample.map((q, idx) => ({
      id: q.id,
      selected: idx < 6 ? q.correct : (q.correct + 1) % 4,
    }));

    const result = gradeTrialAnswers(bank, submissions);
    expect(result.total).toBe(10);
    expect(result.correctCount).toBe(6);
    expect(result.score10).toBe('6.00');
    expect(result.percent).toBe(60);
    expect(Object.keys(result).sort()).toEqual(['correctCount', 'percent', 'score10', 'total']);
  });
});
