import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  DIFF_LABELS,
  getQuestionStats,
  buildExamQuestions,
  gradeExam,
  filterQuestionBank,
} from '../src/core/examEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const questionsPath = path.join(projectRoot, 'src', 'data', 'questions.json');
const bank = JSON.parse(fs.readFileSync(questionsPath, 'utf8'));

test('question bank contains all 325 valid questions without gaps or duplicates', () => {
  assert.equal(bank.length, 325);
  const ids = new Set();
  for (let i = 0; i < bank.length; i++) {
    const q = bank[i];
    assert.equal(q.id, i + 1);
    assert.ok(!ids.has(q.id));
    ids.add(q.id);
    assert.equal(typeof q.question, 'string');
    assert.ok(q.question.length > 0);
    assert.equal(q.options.length, 4);
    assert.ok(Number.isInteger(q.correct) && q.correct >= 0 && q.correct <= 3);
    assert.ok(['easy', 'medium', 'hard'].includes(q.difficulty));
  }

  const stats = getQuestionStats(bank);
  assert.equal(stats.total, 325);
  assert.equal(stats.easy, 68);
  assert.equal(stats.medium, 184);
  assert.equal(stats.hard, 73);
  assert.deepEqual(stats.chapters, [
    { chapter: 'Chương Nhập môn', count: 45 },
    { chapter: 'Chương 1 (1930 - 1945)', count: 60 },
    { chapter: 'Chương 2 (1945 - 1975)', count: 125 },
    { chapter: 'Chương 3 (1975 - nay)', count: 59 },
    { chapter: 'Tổng hợp & Chuyên đề', count: 36 },
  ]);
});

test('buildExamQuestions builds 50 balanced progressive questions preserving right answer after option shuffle', () => {
  let seed = 42;
  const deterministicRng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const exam = buildExamQuestions(
    bank,
    {
      requestedCount: 50,
      orderMode: 'progressive',
      preset: 'balanced',
      shuffleOptions: true,
    },
    deterministicRng
  );

  assert.equal(exam.length, 50);

  const easy = exam.filter((q) => q.difficulty === 'easy').length;
  const med = exam.filter((q) => q.difficulty === 'medium').length;
  const hard = exam.filter((q) => q.difficulty === 'hard').length;
  assert.equal(easy, 20);
  assert.equal(med, 20);
  assert.equal(hard, 10);

  // Verify progressive ordering: easy (1) <= medium (2) <= hard (3)
  for (let i = 1; i < exam.length; i++) {
    assert.ok(
      DIFF_LABELS[exam[i - 1].difficulty].order <= DIFF_LABELS[exam[i].difficulty].order
    );
  }

  // Verify shuffled options still map displayCorrect to exact original correct option text
  for (const q of exam) {
    assert.equal(q.displayOptions[q.displayCorrect], q.options[q.correct]);
  }
});

test('buildExamQuestions supports chapter filter, chapter order, and custom ratios', () => {
  const exam = buildExamQuestions(bank, {
    selectedChapters: ['Chương Nhập môn'],
    requestedCount: 10,
    orderMode: 'chapter',
    preset: 'custom_ratio',
    customRatios: { easy: 50, medium: 30, hard: 20 },
    shuffleOptions: false,
  });

  assert.equal(exam.length, 10);
  for (let i = 0; i < exam.length; i++) {
    assert.equal(exam[i].chapter, 'Chương Nhập môn');
    assert.equal(exam[i].displayCorrect, exam[i].correct);
    if (i > 0) assert.ok(exam[i - 1].id < exam[i].id);
  }
});

test('gradeExam calculates 10-point score, breakdowns, and elapsed time accurately', () => {
  const exam = buildExamQuestions(bank, {
    requestedCount: 10,
    preset: 'balanced',
    shuffleOptions: false,
  });
  const answers = exam.map((q, idx) => (idx < 7 ? q.displayCorrect : (q.displayCorrect + 1) % 4));
  answers[9] = null; // 1 unanswered, 2 wrong, 7 correct

  const result = gradeExam(exam, answers, 3600, 2935);
  assert.equal(result.correctCount, 7);
  assert.equal(result.wrongCount, 3);
  assert.equal(result.score10, '7.00');
  assert.equal(result.percent, 70);
  assert.equal(result.usedMin, 11);
  assert.equal(result.usedSec, 5);
});

test('filterQuestionBank filters by keyword, chapter, and difficulty', () => {
  const filtered = filterQuestionBank(bank, {
    keyword: 'Hồ Chí Minh',
    chapter: 'Chương Nhập môn',
    difficulty: 'easy',
  });
  assert.ok(filtered.length >= 1);
  for (const q of filtered) {
    assert.equal(q.chapter, 'Chương Nhập môn');
    assert.equal(q.difficulty, 'easy');
    const matches =
      q.question.toLowerCase().includes('hồ chí minh') ||
      q.options.some((o) => o.toLowerCase().includes('hồ chí minh'));
    assert.ok(matches);
  }
});

test('standalone index.html and On_Thi_Lich_Su_Dang_325_Cau.html are identical and have valid JS with 325 questions', () => {
  const indexHtml = fs.readFileSync(path.join(projectRoot, 'index.html'), 'utf8');
  const copyHtml = fs.readFileSync(path.join(projectRoot, 'On_Thi_Lich_Su_Dang_325_Cau.html'), 'utf8');
  assert.equal(indexHtml, copyHtml);

  const scriptMatch = indexHtml.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch, 'Missing <script> tag in index.html');
  // Parse syntax via vm.Script (catches any JS syntax errors)
  new vm.Script(scriptMatch[1]);
  assert.ok(indexHtml.includes('id="statTotal"'));
  assert.ok(indexHtml.includes('"id": 325'));
});
