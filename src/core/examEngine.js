/**
 * Pure exam engine logic matching On_Thi_Lich_Su_Dang_325_Cau.html behavior.
 */

export const DIFF_LABELS = {
  easy: { text: 'Dễ', cls: 'badge-easy', order: 1 },
  medium: { text: 'Trung bình', cls: 'badge-medium', order: 2 },
  hard: { text: 'Khó', cls: 'badge-hard', order: 3 },
};

export function shuffleArray(arr, rng = Math.random) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getQuestionStats(bank) {
  const chapters = [...new Set(bank.map((q) => q.chapter))];
  return {
    total: bank.length,
    easy: bank.filter((q) => q.difficulty === 'easy').length,
    medium: bank.filter((q) => q.difficulty === 'medium').length,
    hard: bank.filter((q) => q.difficulty === 'hard').length,
    chapters: chapters.map((chap) => ({
      chapter: chap,
      count: bank.filter((q) => q.chapter === chap).length,
    })),
  };
}

export function buildExamQuestions(bank, config = {}, rng = Math.random) {
  const {
    selectedChapters = [...new Set(bank.map((q) => q.chapter))],
    requestedCount = 50,
    orderMode = 'progressive',
    preset = 'balanced',
    customRatios = { easy: 40, medium: 40, hard: 20 },
    shuffleOptions = true,
  } = config;

  const pool = bank.filter((q) => selectedChapters.includes(q.chapter));
  if (pool.length === 0) return [];

  const targetCount = Math.min(Math.max(1, parseInt(requestedCount, 10) || 50), pool.length);
  const easyPool = shuffleArray(pool.filter((q) => q.difficulty === 'easy'), rng);
  const medPool = shuffleArray(pool.filter((q) => q.difficulty === 'medium'), rng);
  const hardPool = shuffleArray(pool.filter((q) => q.difficulty === 'hard'), rng);

  let chosen = [];
  if (preset === 'only_easy') {
    chosen = easyPool.slice(0, targetCount);
  } else if (preset === 'only_medium') {
    chosen = medPool.slice(0, targetCount);
  } else if (preset === 'only_hard') {
    chosen = hardPool.slice(0, targetCount);
  } else {
    let rE = 0.4;
    let rM = 0.4;
    let rH = 0.2;
    if (preset === 'foundation') {
      rE = 0.6;
      rM = 0.3;
      rH = 0.1;
    } else if (preset === 'advanced') {
      rE = 0.2;
      rM = 0.4;
      rH = 0.4;
    } else if (preset === 'custom_ratio') {
      const eVal = parseFloat(customRatios.easy) || 0;
      const mVal = parseFloat(customRatios.medium) || 0;
      const hVal = parseFloat(customRatios.hard) || 0;
      const sum = eVal + mVal + hVal || 1;
      rE = eVal / sum;
      rM = mVal / sum;
      rH = hVal / sum;
    }

    const nE = Math.round(targetCount * rE);
    const nM = Math.round(targetCount * rM);
    const nH = targetCount - nE - nM;

    chosen = [...easyPool.slice(0, nE), ...medPool.slice(0, nM), ...hardPool.slice(0, nH)];

    if (chosen.length < targetCount) {
      const usedIds = new Set(chosen.map((q) => q.id));
      const leftovers = shuffleArray(pool.filter((q) => !usedIds.has(q.id)), rng);
      chosen = chosen.concat(leftovers.slice(0, targetCount - chosen.length));
    }
  }

  if (orderMode === 'progressive') {
    chosen.sort((a, b) => DIFF_LABELS[a.difficulty].order - DIFF_LABELS[b.difficulty].order);
  } else if (orderMode === 'shuffle') {
    chosen = shuffleArray(chosen, rng);
  } else if (orderMode === 'chapter') {
    chosen.sort((a, b) => a.id - b.id);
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

export function gradeExam(examQuestions, userAnswers, totalSecondsAllocated = 3600, secondsRemaining = 0) {
  let correctCount = 0;
  const diffStats = {
    easy: { label: 'Dễ (Nhận biết)', total: 0, correct: 0 },
    medium: { label: 'Trung bình (Thông hiểu)', total: 0, correct: 0 },
    hard: { label: 'Khó (Vận dụng)', total: 0, correct: 0 },
  };
  const chapStats = {};

  examQuestions.forEach((q, idx) => {
    const isRight = userAnswers[idx] === q.displayCorrect;
    if (isRight) correctCount++;

    diffStats[q.difficulty].total++;
    if (isRight) diffStats[q.difficulty].correct++;

    if (!chapStats[q.chapter]) chapStats[q.chapter] = { total: 0, correct: 0 };
    chapStats[q.chapter].total++;
    if (isRight) chapStats[q.chapter].correct++;
  });

  const score10 = ((correctCount / examQuestions.length) * 10).toFixed(2);
  const timeUsed = totalSecondsAllocated - Math.max(0, secondsRemaining);

  return {
    correctCount,
    wrongCount: examQuestions.length - correctCount,
    total: examQuestions.length,
    score10,
    percent: Math.round((correctCount / examQuestions.length) * 100),
    usedMin: Math.floor(timeUsed / 60),
    usedSec: timeUsed % 60,
    diffStats,
    chapStats,
  };
}

export function filterQuestionBank(bank, { keyword = '', chapter = 'ALL', difficulty = 'ALL' } = {}) {
  const kw = keyword.trim().toLowerCase();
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
