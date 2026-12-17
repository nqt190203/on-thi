'use client';

import { useEffect } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  XCircle,
} from 'lucide-react';
import { DIFF_LABELS } from '@/lib/examEngine';
import { stripStudyNotes } from '@/lib/questionSanitizer';
import type { ExamQuestion } from '@/types/quiz';

interface Props {
  examQuestions: ExamQuestion[];
  userAnswers: Array<number | null>;
  flaggedSet: Set<number>;
  currentIdx: number;
  setCurrentIdx: (idx: number) => void;
  secondsRemaining: number;
  hasTimeLimit?: boolean;
  isSubmitted: boolean;
  selectedMode: 'exam' | 'practice' | 'custom';
  onSelectOption: (optIdx: number) => void;
  onClearChoice: () => void;
  onToggleFlag: () => void;
  onConfirmSubmit: () => void;
  onBackToResult: () => void;
}

const DIFF_BADGE_MAP = {
  easy: 'badge-easy',
  medium: 'badge-medium',
  hard: 'badge-hard',
} as const;

export function ExamRunner({
  examQuestions,
  userAnswers,
  flaggedSet,
  currentIdx,
  setCurrentIdx,
  secondsRemaining,
  hasTimeLimit = true,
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
    <div className="exam-layout">
      <div>
        <div className="question-card">
          <div className="q-meta">
            <div className="q-number">
              Câu {currentIdx + 1} / {examQuestions.length}
            </div>
            <div className="q-tags">
              <span className="badge badge-gray">{q.chapter}</span>
              <span className={`badge ${DIFF_BADGE_MAP[q.difficulty]}`}>{diffInfo.text}</span>
              <button
                onClick={onToggleFlag}
                className={`btn btn-outline flag-btn ${flaggedSet.has(currentIdx) ? 'active' : ''}`}
                style={{ padding: '4px 10px', fontSize: '0.8rem' }}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{flaggedSet.has(currentIdx) ? 'Đã đánh dấu' : 'Đánh dấu'}</span>
              </button>
            </div>
          </div>

          <div className="q-text">{stripStudyNotes(q.question)}</div>

          <div className="options-list">
            {q.displayOptions.map((optText, idx) => {
              let cls = 'option-btn';
              if (showAnswerNow) {
                cls += ' locked';
                if (idx === q.displayCorrect) cls += ' correct';
                else if (idx === userChoice && userChoice !== q.displayCorrect) cls += ' wrong';
              } else if (idx === userChoice) {
                cls += ' selected';
              }

              return (
                <button key={idx} onClick={() => onSelectOption(idx)} className={cls}>
                  <span className="opt-letter">{letters[idx]}</span>
                  <span>{optText}</span>
                </button>
              );
            })}
          </div>

          {showAnswerNow && (
            <div
              className="mt-4 rounded-xl px-4 py-3 text-sm flex items-center gap-2"
              style={{
                background:
                  userChoice === q.displayCorrect
                    ? 'var(--success-bg)'
                    : userChoice === null
                      ? '#fef3c7'
                      : 'var(--danger-bg)',
                border:
                  userChoice === q.displayCorrect
                    ? '1px solid var(--success-border)'
                    : userChoice === null
                      ? '1px solid #fde68a'
                      : '1px solid var(--danger-border)',
                color:
                  userChoice === q.displayCorrect
                    ? '#14532d'
                    : userChoice === null
                      ? '#92400e'
                      : '#7f1d1d',
              }}
            >
              {userChoice === q.displayCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Chính xác!</strong> Đáp án đúng là <strong>{letters[q.displayCorrect]}</strong>.
                  </span>
                </>
              ) : userChoice === null ? (
                <>
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Chưa chọn đáp án.</strong> Đáp án đúng là <strong>{letters[q.displayCorrect]}</strong>.
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Chưa chính xác.</strong> Bạn chọn <strong>{letters[userChoice]}</strong> — Đáp án đúng là{' '}
                    <strong>{letters[q.displayCorrect]}</strong>.
                  </span>
                </>
              )}
            </div>
          )}

          <div className="q-footer">
            <button
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx(currentIdx - 1)}
              className="btn btn-outline"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Câu trước</span>
            </button>
            <div className="flex gap-2">
              <button
                disabled={isSubmitted || userChoice === null}
                onClick={onClearChoice}
                className="btn btn-outline"
              >
                Xóa lựa chọn
              </button>
              <button
                disabled={currentIdx === examQuestions.length - 1}
                onClick={() => setCurrentIdx(currentIdx + 1)}
                className="btn btn-primary"
              >
                <span>Câu tiếp theo</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <aside className="sidebar-card">
        {hasTimeLimit && (
          <div className={`timer-box ${secondsRemaining <= 300 && !isSubmitted ? 'warning' : ''}`}>
            <div className="timer-lbl">Thời gian còn lại</div>
            <div className="timer-val">
              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
            </div>
          </div>
        )}

        <div className="flex justify-between text-xs font-semibold text-slate-700 mb-2.5">
          <span>Tiến độ làm bài</span>
          <span>
            {answeredCount} / {examQuestions.length} câu
          </span>
        </div>

        <div className="nav-grid">
          {examQuestions.map((item, idx) => {
            let cls = 'nav-item';
            if (idx === currentIdx) cls += ' current';
            if (flaggedSet.has(idx)) cls += ' flagged';
            if (isSubmitted || (selectedMode === 'practice' && userAnswers[idx] !== null)) {
              if (userAnswers[idx] === item.displayCorrect) cls += ' res-correct';
              else if (userAnswers[idx] !== null) cls += ' res-wrong';
            } else if (userAnswers[idx] !== null) {
              cls += ' answered';
            }
            return (
              <button key={idx} onClick={() => setCurrentIdx(idx)} className={cls}>
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div className="legend">
          <span>
            <i className="dot" style={{ background: '#dbeafe', border: '1px solid #93c5fd' }} /> Đã làm
          </span>
          <span>
            <i className="dot" style={{ background: '#fff', border: '1px solid #cbd5e1' }} /> Chưa làm
          </span>
          <span>
            <i className="dot" style={{ background: '#d97706' }} /> Cắm cờ
          </span>
        </div>

        {!isSubmitted ? (
          <button
            onClick={onConfirmSubmit}
            className="btn btn-success w-full"
            style={{ padding: 11 }}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Nộp bài &amp; Chấm điểm</span>
          </button>
        ) : (
          <button onClick={onBackToResult} className="btn btn-outline w-full mt-2">
            <BarChart3 className="w-4 h-4" />
            <span>Quay lại bảng điểm</span>
          </button>
        )}
      </aside>
    </div>
  );
}
