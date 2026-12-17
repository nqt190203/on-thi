'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  LogIn,
  Play,
  RotateCcw,
  Zap,
} from 'lucide-react';
import { DIFF_LABELS } from '@/lib/examEngine';
import { stripStudyNotes } from '@/lib/questionSanitizer';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import type { QuizItem, SubjectCatalogItem, TrialGradeResult, TrialQuestion } from '@/types/quiz';

interface Props {
  subject: SubjectCatalogItem;
  quiz?: QuizItem | null;
  resetSignal?: number;
  onActiveStateChange?: (isInProgress: boolean) => void;
}

const DIFF_BADGE_MAP = {
  easy: 'badge-easy',
  medium: 'badge-medium',
  hard: 'badge-hard',
} as const;

export function GuestTrialView({
  subject,
  quiz,
  resetSignal = 0,
  onActiveStateChange,
}: Props) {
  const activeCount = quiz ? quiz.question_count : subject.question_count;
  const authNext = `/subjects/${subject.slug}${quiz ? `?quiz=${quiz.slug}` : ''}`;
  const [trialCount, setTrialCount] = useState<number>(10);
  const [questions, setQuestions] = useState<TrialQuestion[]>([]);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrialGradeResult | null>(null);
  const [error, setError] = useState('');
  const [confirmStartOpen, setConfirmStartOpen] = useState(false);

  useEffect(() => {
    onActiveStateChange?.(questions.length > 0 && !result);
  }, [questions.length, result, onActiveStateChange]);

  useEffect(() => {
    if (resetSignal > 0) {
      setQuestions([]);
      setAnswers([]);
      setCurrentIdx(0);
      setResult(null);
      setError('');
    }
  }, [resetSignal]);

  async function startTrial() {
    setConfirmStartOpen(false);
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(`/api/subjects/${subject.slug}/trial`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: trialCount, quizId: quiz?.id ?? null }),
      });
      const data = (await res.json()) as { questions?: TrialQuestion[]; error?: string };
      if (!res.ok || !data.questions?.length) {
        throw new Error(data.error || 'Không thể tải câu hỏi làm thử.');
      }
      setQuestions(data.questions);
      setAnswers(new Array(data.questions.length).fill(null));
      setCurrentIdx(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Lỗi tải đề làm thử.');
    } finally {
      setLoading(false);
    }
  }

  async function submitTrial() {
    setLoading(true);
    setError('');
    try {
      const payload = questions.map((q, idx) => ({
        id: q.id,
        selected: answers[idx],
      }));
      const res = await fetch(`/api/subjects/${subject.slug}/trial/grade`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: payload, quizId: quiz?.id ?? null }),
      });
      const data = (await res.json()) as TrialGradeResult & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Lỗi chấm bài.');
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể chấm bài.');
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <div className="result-banner max-w-3xl mx-auto">
        <div className="score-circle">
          <div className="big">{result.score10}</div>
          <div className="sub">THANG ĐIỂM 10</div>
        </div>

        <div>
          <h2 className="text-xl font-extrabold text-slate-900 mb-1.5">
            Kết quả làm thử ({result.correctCount}/{result.total} câu)
          </h2>
          <p className="text-sm text-slate-600 mb-3.5">
            Bạn trả lời đúng <strong>{result.correctCount}/{result.total}</strong> câu ({result.percent}%).
          </p>

          <div className="notice-banner notice-banner-warn mb-4">
            <span className="inline-flex items-start gap-2">
              <Lock className="w-4 h-4 mt-0.5 shrink-0" />
              <span>
                <strong>Chế độ Khách chỉ hiển thị điểm tổng:</strong> Để xem chi tiết đáp án đúng/sai từng câu, thi đầy đủ 3 chế độ (50 câu/60 phút) và tải tài liệu ôn tập, vui lòng đăng nhập tài khoản miễn phí.
              </span>
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link href={`/auth?next=${encodeURIComponent(authNext)}`} className="btn btn-primary">
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập / Đăng ký để xem đáp án</span>
            </Link>
            <button
              onClick={() => {
                setQuestions([]);
                setResult(null);
              }}
              className="btn btn-outline"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Làm thử lượt khác</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">Làm thử nhanh (Chế độ Khách)</h3>
              <p className="text-sm text-slate-500 mt-1">
                Chọn từ <strong>5 đến 10 câu</strong> ngẫu nhiên của{' '}
                <strong>{quiz ? quiz.title : subject.title}</strong> để trải nghiệm giao diện phòng thi. Sau khi nộp bài, hệ thống chỉ hiển thị tổng điểm.
              </p>
            </div>

            {error && (
              <div className="notice-banner notice-banner-primary">
                <span className="inline-flex items-center gap-2 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </span>
              </div>
            )}

            <div>
              <label className="form-label" htmlFor="selTrialCount">
                Số lượng câu làm thử (5–10)
              </label>
              <select
                id="selTrialCount"
                value={trialCount}
                onChange={(e) => setTrialCount(Number(e.target.value))}
                className="field-input"
              >
                <option value={5}>5 câu hỏi</option>
                <option value={7}>7 câu hỏi</option>
                <option value={10}>10 câu hỏi</option>
              </select>
            </div>
          </div>

          <button
            onClick={() => setConfirmStartOpen(true)}
            disabled={loading || activeCount === 0}
            className="w-full py-3 px-4 rounded-xl bg-[#d97706] hover:bg-[#b45309] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{loading ? 'Đang tạo đề làm thử...' : `Bắt đầu làm thử ${trialCount} câu`}</span>
          </button>
        </div>

        <ConfirmModal
          open={confirmStartOpen}
          title="Xác nhận sẵn sàng làm thử"
          description="Hệ thống sẽ tạo ngẫu nhiên bộ câu hỏi làm thử dành cho Khách."
          icon={<Play className="w-5 h-5" />}
          iconToneClass="bg-amber-50 border border-amber-100 text-amber-700"
          cancelLabel="Xem lại"
          confirmLabel="Sẵn sàng, Bắt đầu ngay!"
          onCancel={() => setConfirmStartOpen(false)}
          onConfirm={() => void startTrial()}
        >
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs sm:text-sm text-slate-700 space-y-1">
            <div>
              <strong>Bài trắc nghiệm:</strong> {quiz ? quiz.title : subject.title}
            </div>
            <div>
              <strong>Số lượng câu:</strong> {trialCount} câu ngẫu nhiên
            </div>
          </div>
        </ConfirmModal>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 text-[#b91c1c] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">Mở khóa toàn bộ bài thi</h3>
              <p className="text-sm text-slate-600 mt-1">
                Đăng ký tài khoản miễn phí để sử dụng đầy đủ 3 chế độ luyện đề:
              </p>
            </div>
            <ul className="space-y-2 text-sm text-slate-700">
              {[
                `Thi thử chuẩn ${Math.min(50, Math.max(1, activeCount))} câu hỏi phân tầng Dễ → Khó`,
                'Ôn tập tức thì & tùy chỉnh bộ đề theo chương',
                'Xem chi tiết đáp án đúng/sai & làm lại các câu sai',
                'Lưu lịch sử làm bài & tải kho tài liệu ôn tập',
              ].map((line) => (
                <li key={line} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#b91c1c] shrink-0" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            href={`/auth?next=${encodeURIComponent(authNext)}`}
            className="w-full py-3 px-4 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-sm"
          >
            <LogIn className="w-4 h-4" />
            <span>Đăng nhập / Đăng ký ngay</span>
          </Link>
        </div>
      </div>
    );
  }

  const q = questions[currentIdx];
  const letters = ['A', 'B', 'C', 'D'];
  const diffInfo = DIFF_LABELS[q.difficulty];
  const answeredCount = answers.filter((a) => a !== null).length;

  return (
    <div className="exam-layout">
      <div>
        <div className="question-card">
          <div className="q-meta">
            <div className="q-number">
              Làm thử • Câu {currentIdx + 1} / {questions.length}
            </div>
            <div className="q-tags">
              <span className="badge badge-gray">{q.chapter}</span>
              <span className={`badge ${DIFF_BADGE_MAP[q.difficulty]}`}>{diffInfo.text}</span>
            </div>
          </div>

          <div className="q-text">{stripStudyNotes(q.question)}</div>

          <div className="options-list">
            {q.options.map((opt, idx) => {
              const isSelected = answers[currentIdx] === idx;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    const next = [...answers];
                    next[currentIdx] = idx;
                    setAnswers(next);
                  }}
                  className={`option-btn ${isSelected ? 'selected' : ''}`}
                >
                  <span className="opt-letter">{letters[idx]}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="q-footer">
            <button
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="btn btn-outline"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Câu trước</span>
            </button>
            <button
              disabled={currentIdx === questions.length - 1}
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              className="btn btn-primary"
            >
              <span>Câu tiếp theo</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <aside className="sidebar-card">
        <div className="flex justify-between text-xs font-semibold text-slate-700 mb-2.5">
          <span>Tiến độ làm thử</span>
          <span>
            {answeredCount} / {questions.length} câu
          </span>
        </div>

        <div className="nav-grid">
          {questions.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIdx(idx)}
              className={`nav-item ${idx === currentIdx ? 'current' : ''} ${
                answers[idx] !== null ? 'answered' : ''
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <div className="legend">
          <span>
            <i className="dot" style={{ background: '#dbeafe', border: '1px solid #93c5fd' }} /> Đã làm
          </span>
          <span>
            <i className="dot" style={{ background: '#fff', border: '1px solid #cbd5e1' }} /> Chưa làm
          </span>
        </div>

        <button
          onClick={submitTrial}
          disabled={loading}
          className="btn btn-success w-full"
          style={{ padding: 11 }}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{loading ? 'Đang chấm điểm...' : 'Nộp bài & Xem điểm'}</span>
        </button>
      </aside>
    </div>
  );
}
