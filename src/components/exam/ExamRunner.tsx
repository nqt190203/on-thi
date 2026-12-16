'use client';

import { useEffect } from 'react';
import { DIFF_LABELS } from '@/lib/examEngine';
import type { ExamQuestion } from '@/types/quiz';

interface Props {
  examQuestions: ExamQuestion[];
  userAnswers: Array<number | null>;
  flaggedSet: Set<number>;
  currentIdx: number;
  setCurrentIdx: (idx: number) => void;
  secondsRemaining: number;
  isSubmitted: boolean;
  selectedMode: 'exam' | 'practice' | 'custom';
  onSelectOption: (optIdx: number) => void;
  onClearChoice: () => void;
  onToggleFlag: () => void;
  onConfirmSubmit: () => void;
  onBackToResult: () => void;
}

export function ExamRunner({
  examQuestions,
  userAnswers,
  flaggedSet,
  currentIdx,
  setCurrentIdx,
  secondsRemaining,
  isSubmitted,
  selectedMode,
  onSelectOption,
  onClearChoice,
  onToggleFlag,
  onConfirmSubmit,
  onBackToResult,
}: Props) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;

      const key = e.key.toUpperCase();
      if (key === '1' || key === 'A') onSelectOption(0);
      else if (key === '2' || key === 'B') onSelectOption(1);
      else if (key === '3' || key === 'C') onSelectOption(2);
      else if (key === '4' || key === 'D') onSelectOption(3);
      else if (e.key === 'ArrowLeft' && currentIdx > 0) setCurrentIdx(currentIdx - 1);
      else if (e.key === 'ArrowRight' && currentIdx < examQuestions.length - 1) setCurrentIdx(currentIdx + 1);
      else if (key === 'F') onToggleFlag();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentIdx, examQuestions.length, onSelectOption, onToggleFlag, setCurrentIdx]);

  const q = examQuestions[currentIdx];
  const letters = ['A', 'B', 'C', 'D'];
  const userChoice = userAnswers[currentIdx];
  const showAnswerNow = isSubmitted || (selectedMode === 'practice' && userChoice !== null);
  const diffInfo = DIFF_LABELS[q.difficulty];

  const mins = Math.floor(Math.max(0, secondsRemaining) / 60);
  const secs = Math.max(0, secondsRemaining) % 60;
  const answeredCount = userAnswers.filter((a) => a !== null).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_310px] gap-6 items-start">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200">
          <div className="font-bold text-red-700 text-sm">
            Câu {currentIdx + 1} / {examQuestions.length}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
              {q.chapter}
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${diffInfo.badgeClass}`}>
              {diffInfo.text}
            </span>
            <button
              onClick={onToggleFlag}
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                flaggedSet.has(currentIdx)
                  ? 'bg-amber-50 border-amber-500 text-amber-800'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              {flaggedSet.has(currentIdx) ? '🚩 Đã đánh dấu' : '🚩 Đánh dấu'}
            </button>
          </div>
        </div>

        <p className="font-semibold text-slate-900 text-base sm:text-lg mb-5 leading-relaxed">
          {q.question}
        </p>

        <div className="space-y-2.5">
          {q.displayOptions.map((optText, idx) => {
            let btnClass = 'border-slate-200 bg-white hover:border-slate-400';
            let letterClass = 'bg-slate-100 text-slate-700';

            if (showAnswerNow) {
              if (idx === q.displayCorrect) {
                btnClass = 'border-emerald-700 bg-emerald-50 text-emerald-950 font-semibold';
                letterClass = 'bg-emerald-700 text-white';
              } else if (idx === userChoice && userChoice !== q.displayCorrect) {
                btnClass = 'border-red-600 bg-red-50 text-red-900';
                letterClass = 'bg-red-600 text-white';
              }
            } else if (idx === userChoice) {
              btnClass = 'border-blue-600 bg-blue-50';
              letterClass = 'bg-blue-600 text-white';
            }

            return (
              <button
                key={idx}
                onClick={() => onSelectOption(idx)}
                className={`w-full text-left flex items-start gap-3 px-4 py-3 rounded-xl border-2 transition cursor-pointer ${btnClass}`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${letterClass}`}
                >
                  {letters[idx]}
                </span>
                <span className="text-sm sm:text-base">{optText}</span>
              </button>
            );
          })}
        </div>

        {showAnswerNow && (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 text-sm ${
              userChoice === q.displayCorrect
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : userChoice === null
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {userChoice === q.displayCorrect ? (
              <>
                ✅ <strong>Chính xác!</strong> Đáp án đúng là <strong>{letters[q.displayCorrect]}</strong>.
              </>
            ) : userChoice === null ? (
              <>
                ⚠️ <strong>Chưa chọn đáp án.</strong> Đáp án đúng là <strong>{letters[q.displayCorrect]}</strong>.
              </>
            ) : (
              <>
                ❌ <strong>Chưa chính xác.</strong> Bạn chọn <strong>{letters[userChoice]}</strong> — Đáp án đúng là{' '}
                <strong>{letters[q.displayCorrect]}</strong>.
              </>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 mt-6 pt-4 border-t border-slate-200">
          <button
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx(currentIdx - 1)}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            ← Câu trước
          </button>
          <div className="flex gap-2">
            <button
              disabled={isSubmitted || userChoice === null}
              onClick={onClearChoice}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold disabled:opacity-40 cursor-pointer"
            >
              Xóa lựa chọn
            </button>
            <button
              disabled={currentIdx === examQuestions.length - 1}
              onClick={() => setCurrentIdx(currentIdx + 1)}
              className="px-4 py-2 rounded-xl bg-red-700 text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
            >
              Câu tiếp theo →
            </button>
          </div>
        </div>
      </div>

      <aside className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 space-y-4 lg:sticky lg:top-20">
        <div
          className={`rounded-xl border p-3 text-center ${
            secondsRemaining <= 300 && !isSubmitted
              ? 'bg-red-50 border-red-500 timer-warning'
              : 'bg-red-50 border-red-200'
          }`}
        >
          <div className="text-[11px] font-bold uppercase text-red-800">Thời gian còn lại</div>
          <div className="text-3xl font-extrabold text-red-700 tabular-nums">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </div>
        </div>

        <div className="flex justify-between text-xs font-semibold text-slate-600">
          <span>Tiến độ làm bài</span>
          <span>
            {answeredCount} / {examQuestions.length} câu
          </span>
        </div>

        <div className="grid grid-cols-5 gap-1.5 max-h-72 overflow-y-auto pr-1">
          {examQuestions.map((item, idx) => {
            let cls = 'bg-white border-slate-200 text-slate-800';
            if (isSubmitted || (selectedMode === 'practice' && userAnswers[idx] !== null)) {
              if (userAnswers[idx] === item.displayCorrect) cls = 'bg-emerald-100 border-emerald-300 text-emerald-800';
              else if (userAnswers[idx] !== null) cls = 'bg-red-100 border-red-300 text-red-800';
            } else if (userAnswers[idx] !== null) {
              cls = 'bg-blue-100 border-blue-300 text-blue-800';
            }
            return (
              <button
                key={idx}
                onClick={() => setCurrentIdx(idx)}
                className={`relative h-9 rounded-lg border text-xs font-bold cursor-pointer ${
                  idx === currentIdx ? 'ring-2 ring-red-700 ring-offset-1 ' : ''
                }${cls}`}
              >
                {idx + 1}
                {flaggedSet.has(idx) && (
                  <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-500" />
                )}
              </button>
            );
          })}
        </div>

        {!isSubmitted ? (
          <button
            onClick={onConfirmSubmit}
            className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm cursor-pointer"
          >
            ✅ Nộp bài & Chấm điểm
          </button>
        ) : (
          <button
            onClick={onBackToResult}
            className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 font-semibold text-sm cursor-pointer"
          >
            📊 Quay lại bảng điểm
          </button>
        )}
      </aside>
    </div>
  );
}
