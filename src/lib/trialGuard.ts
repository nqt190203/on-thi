import { stripStudyNotes } from '@/lib/questionSanitizer';
import type { Question, TrialGradeResult, TrialQuestion } from '@/types/quiz';

export const MIN_TRIAL_QUESTIONS = 5;
export const MAX_TRIAL_QUESTIONS = 10;

export function clampTrialCount(requested: number): number {
  const n = Number.isFinite(requested) ? Math.floor(requested) : MAX_TRIAL_QUESTIONS;
  return Math.min(Math.max(n, MIN_TRIAL_QUESTIONS), MAX_TRIAL_QUESTIONS);
}

/**
 * Strips answer key (`correct`) and self-study notes before sending trial questions to unauthenticated guests.
 */
export function sanitizeTrialQuestions(questions: Question[], limit = MAX_TRIAL_QUESTIONS): TrialQuestion[] {
  const capped = clampTrialCount(limit);
  return questions.slice(0, capped).map((q) => ({
    id: String(q.id),
    chapter: q.chapter,
    section: q.section,
    question: stripStudyNotes(q.question),
    options: [...q.options],
    difficulty: q.difficulty,
  }));
}

/**
 * Server-side grading for guest trial mode: returns ONLY summary score & count,
 * never revealing per-question correctness or correct option index.
 */
export function gradeTrialAnswers(
  bank: Question[],
  submissions: Array<{ id: string; selected: number | null }>
): TrialGradeResult {
  const byId = new Map(bank.map((q) => [String(q.id), q]));
  const capped = submissions.slice(0, MAX_TRIAL_QUESTIONS);
  let total = 0;
  let correctCount = 0;

  for (const item of capped) {
    const q = byId.get(String(item.id));
    if (!q) continue;
    total++;
    if (item.selected !== null && item.selected === q.correct) {
      correctCount++;
    }
  }

  const score10 = total > 0 ? ((correctCount / total) * 10).toFixed(2) : '0.00';
  const percent = total > 0 ? Math.round((correctCount / total) * 100) : 0;

  return { total, correctCount, score10, percent };
}
