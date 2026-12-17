import type { Difficulty, ExamQuestion, GradeResult, Question } from '@/types/quiz';

export const DIFF_LABELS: Record<Difficulty, { text: string; badgeClass: string; order: number }> = {
  easy: { text: 'Dễ', badgeClass: 'bg-emerald-100 text-emerald-800', order: 1 },
  medium: { text: 'Trung bình', badgeClass: 'bg-amber-100 text-amber-800', order: 2 },
  hard: { text: 'Khó', badgeClass: 'bg-red-100 text-red-800', order: 3 },
};

export type OrderMode = 'progressive' | 'shuffle' | 'chapter';
export type DiffPreset =
  | 'balanced'
  | 'foundation'
  | 'advanced'
  | 'all_random'
  | 'only_easy'
  | 'only_medium'
  | 'only_hard'
  | 'custom_ratio';

export interface BuildExamConfig {
  selectedChapters?: string[];
  requestedCount?: number;
  orderMode?: OrderMode;
  preset?: DiffPreset;
  customRatios?: { easy: number; medium: number; hard: number };
  shuffleOptions?: boolean;
}

export function shuffleArray<T>(arr: T[], rng: () => number = Math.random): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildExamQuestions(
  bank: Question[],
  config: BuildExamConfig = {},
  rng: () => number = Math.random
): ExamQuestion[] {
  const chapters = [...new Set(bank.map((q) => q.chapter))];
  const {
    selectedChapters = chapters,
    requestedCount = 50,
    orderMode = 'progressive',
    preset = 'balanced',
    customRatios = { easy: 40, medium: 40, hard: 20 },
    shuffleOptions = true,
  } = config;

  const pool = bank.filter((q) => selectedChapters.includes(q.chapter));
  if (pool.length === 0) return [];

  const targetCount = Math.min(Math.max(1, requestedCount || 50), pool.length);
  const easyPool = shuffleArray(pool.filter((q) => q.difficulty === 'easy'), rng);
  const medPool = shuffleArray(pool.filter((q) => q.difficulty === 'medium'), rng);
  const hardPool = shuffleArray(pool.filter((q) => q.difficulty === 'hard'), rng);

  let chosen: Question[] = [];
  if (preset === 'all_random') {
    chosen = shuffleArray(pool, rng).slice(0, targetCount);
  } else {
    let rE = 0.4;
    let rM = 0.4;
    let rH = 0.2;
    let backfillOrder: Difficulty[] = ['medium', 'easy', 'hard'];

    if (preset === 'only_easy') {
      rE = 0.6;
      rM = 0.3;
      rH = 0.1;
      backfillOrder = ['easy', 'medium', 'hard'];
    } else if (preset === 'only_medium') {
      rE = 0.2;
      rM = 0.5;
      rH = 0.3;
      backfillOrder = ['medium', 'hard', 'easy'];
    } else if (preset === 'only_hard') {
      rE = 0.1;
      rM = 0.35;
      rH = 0.55;
      backfillOrder = ['hard', 'medium', 'easy'];
    } else if (preset === 'foundation') {
      rE = 0.6;
      rM = 0.3;
      rH = 0.1;
      backfillOrder = ['easy', 'medium', 'hard'];
    } else if (preset === 'advanced') {
      rE = 0.2;
      rM = 0.4;
      rH = 0.4;
      backfillOrder = ['hard', 'medium', 'easy'];
    } else if (preset === 'custom_ratio') {
      const eVal = customRatios.easy || 0;
      const mVal = customRatios.medium || 0;
      const hVal = customRatios.hard || 0;
      const sum = eVal + mVal + hVal || 1;
      rE = eVal / sum;
      rM = mVal / sum;
      rH = hVal / sum;
    }

    const nE = Math.round(targetCount * rE);
    const nM = Math.round(targetCount * rM);
    const nH = Math.max(0, targetCount - nE - nM);

    chosen = [...easyPool.slice(0, nE), ...medPool.slice(0, nM), ...hardPool.slice(0, nH)];

    if (chosen.length < targetCount) {
      const usedIds = new Set(chosen.map((q) => q.id));
      const poolByDiff: Record<Difficulty, Question[]> = {
        easy: easyPool,
        medium: medPool,
        hard: hardPool,
      };
      for (const diff of backfillOrder) {
        if (chosen.length >= targetCount) break;
        const extras = poolByDiff[diff].filter((q) => !usedIds.has(q.id));
        const take = extras.slice(0, targetCount - chosen.length);
        chosen = chosen.concat(take);
        for (const q of take) usedIds.add(q.id);
      }
    }
  }

  if (orderMode === 'progressive') {
    chosen.sort((a, b) => DIFF_LABELS[a.difficulty].order - DIFF_LABELS[b.difficulty].order);
  } else if (orderMode === 'shuffle') {
    chosen = shuffleArray(chosen, rng);
  } else if (orderMode === 'chapter') {
    chosen.sort((a, b) => a.chapter.localeCompare(b.chapter, 'vi'));
  }

  return chosen.map((q) => {
    const indexedOpts = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correct }));
    const finalOpts = shuffleOptions ? shuffleArray(indexedOpts, rng) : indexedOpts;
    return {
      ...q,
      displayOptions: finalOpts.map((o) => o.text),
      displayCorrect: finalOpts.findIndex((o) => o.isCorrect),
    };
  });
}

export function gradeExam(
  examQuestions: ExamQuestion[],
  userAnswers: Array<number | null>,
  totalSecondsAllocated = 3600,
  secondsRemaining = 0,
  elapsedSecondsOverride?: number
): GradeResult {
  let correctCount = 0;
  const diffStats: GradeResult['diffStats'] = {
    easy: { label: 'Dễ (Nhận biết)', total: 0, correct: 0 },
    medium: { label: 'Trung bình (Thông hiểu)', total: 0, correct: 0 },
    hard: { label: 'Khó (Vận dụng)', total: 0, correct: 0 },
  };
  const chapStats: GradeResult['chapStats'] = {};

  examQuestions.forEach((q, idx) => {
    const isRight = userAnswers[idx] === q.displayCorrect;
    if (isRight) correctCount++;

    diffStats[q.difficulty].total++;
    if (isRight) diffStats[q.difficulty].correct++;

    if (!chapStats[q.chapter]) chapStats[q.chapter] = { total: 0, correct: 0 };
    chapStats[q.chapter].total++;
    if (isRight) chapStats[q.chapter].correct++;
  });

  const total = examQuestions.length || 1;
  const score10 = ((correctCount / total) * 10).toFixed(2);
  const timeUsed =
    typeof elapsedSecondsOverride === 'number'
      ? Math.max(0, Math.round(elapsedSecondsOverride))
      : Math.max(0, totalSecondsAllocated - Math.max(0, secondsRemaining));

  return {
    correctCount,
    wrongCount: examQuestions.length - correctCount,
    total: examQuestions.length,
    score10,
    percent: Math.round((correctCount / total) * 100),
    usedMin: Math.floor(timeUsed / 60),
    usedSec: timeUsed % 60,
    diffStats,
    chapStats,
  };
}

export function filterQuestionBank(
  bank: Question[],
  filters: { keyword?: string; chapter?: string; difficulty?: string } = {}
): Question[] {
  const kw = (filters.keyword ?? '').trim().toLowerCase();
  const chapter = filters.chapter ?? 'ALL';
  const difficulty = filters.difficulty ?? 'ALL';

  return bank.filter((q) => {
    if (chapter !== 'ALL' && q.chapter !== chapter) return false;
    if (difficulty !== 'ALL' && q.difficulty !== difficulty) return false;
    if (kw) {
      const inQ = q.question.toLowerCase().includes(kw);
      const inOpts = q.options.some((o) => o.toLowerCase().includes(kw));
      if (!inQ && !inOpts) return false;
    }
    return true;
  });
}
