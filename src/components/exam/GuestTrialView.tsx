'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Lock, Play, CheckCircle2, RotateCcw } from 'lucide-react';
import { DIFF_LABELS } from '@/lib/examEngine';
import type { SubjectCatalogItem, TrialGradeResult, TrialQuestion } from '@/types/quiz';

interface Props {
  subject: SubjectCatalogItem;
}

export function GuestTrialView({ subject }: Props) {
  const [trialCount, setTrialCount] = useState<number>(10);
  const [questions, setQuestions] = useState<TrialQuestion[]>([]);
  const [answers, setAnswers] = useState<Array<number | null>>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrialGradeResult | null>(null);
  const [error, setError] = useState('');

  async function startTrial() {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(`/api/subjects/${subject.slug}/trial`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ count: trialCount }),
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
        body: JSON.stringify({ answers: payload }),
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
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-5">
        <div className="w-28 h-28 mx-auto rounded-full bg-red-50 border-4 border-red-700 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-red-700">{result.score10}</span>
          <span className="text-[11px] font-semibold text-slate-500">THANG ĐIỂM 10</span>
        </div>

        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-slate-900">Kết quả làm thử</h2>
          <p className="text-slate-600">
            Bạn trả lời đúng <strong className="text-red-700">{result.correctCount}/{result.total}</strong> câu ({result.percent}%).
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-left text-sm text-amber-950 flex items-start gap-3">
          <Lock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Chế độ Khách chỉ hiển thị điểm tổng:</strong> Để bảo mật bộ đề, chi tiết đáp án đúng/sai từng câu, chế độ thi full 50 câu/60 phút, tra cứu ngân hàng câu hỏi và tải tài liệu chỉ mở sau khi đăng nhập.
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/auth?next=/subjects/${subject.slug}`}
            className="px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white font-semibold text-sm transition"
          >
            Đăng nhập / Đăng ký để xem đáp án & thi đầy đủ
          </Link>
          <button
            onClick={() => {
              setQuestions([]);
              setResult(null);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Làm thử lượt khác
          </button>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-sm p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">Làm thử nhanh (Chế độ Khách)</h2>
            <p className="text-sm text-slate-600">
              Chọn từ 5 đến 10 câu ngẫu nhiên của môn <strong>{subject.title}</strong> để trải nghiệm giao diện phòng thi. Nộp bài sẽ hiện điểm tổng (không hiển thị đáp án chi tiết).
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Số câu làm thử (5–10)</label>
              <select
                value={trialCount}
                onChange={(e) => setTrialCount(Number(e.target.value))}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value={5}>5 câu hỏi</option>
                <option value={7}>7 câu hỏi</option>
                <option value={10}>10 câu hỏi</option>
              </select>
            </div>

            <button
              onClick={startTrial}
              disabled={loading || subject.question_count === 0}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-semibold text-sm transition cursor-pointer"
            >
              <Play className="w-4 h-4" />
              {loading ? 'Đang tạo đề...' : `Bắt đầu làm thử ${trialCount} câu`}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-900 text-white p-6 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-amber-300 text-xs font-bold uppercase">
              <Lock className="w-4 h-4" /> Mở khóa toàn bộ môn học
            </div>
            <h3 className="font-bold text-lg">Đăng nhập tài khoản miễn phí</h3>
            <ul className="text-sm text-slate-300 space-y-1.5 list-disc pl-4">
              <li>Thi thử full {subject.question_count} câu hỏi phân tầng</li>
              <li>Xem chi tiết đáp án đúng/sai & làm lại câu sai</li>
              <li>Tra cứu toàn bộ ngân hàng câu hỏi & tài liệu</li>
              <li>Lưu lịch sử & biểu đồ tiến độ cá nhân</li>
            </ul>
          </div>
          <Link
            href={`/auth?next=/subjects/${subject.slug}`}
            className="w-full text-center py-2.5 rounded-xl bg-red-600 hover:bg-red-500 font-semibold text-sm transition"
          >
            Đăng nhập / Đăng ký ngay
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
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-start">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200">
          <span className="font-bold text-red-700 text-sm">
            Làm thử • Câu {currentIdx + 1} / {questions.length}
          </span>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
              {q.chapter}
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${diffInfo.badgeClass}`}>
              {diffInfo.text}
            </span>
          </div>
        </div>

        <p className="font-semibold text-slate-900 text-base sm:text-lg mb-5">{q.question}</p>

        <div className="space-y-2.5">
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
                className={`w-full text-left flex items-start gap-3 px-4 py-3 rounded-xl border-2 transition cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                    isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {letters[idx]}
                </span>
                <span className="text-sm sm:text-base text-slate-800">{opt}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-200">
          <button
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            ← Câu trước
          </button>
          <button
            disabled={currentIdx === questions.length - 1}
            onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
            className="px-4 py-2 rounded-xl bg-red-700 text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            Câu tiếp →
          </button>
        </div>
      </div>

      <aside className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 space-y-4">
        <div className="flex justify-between text-xs font-semibold text-slate-600">
          <span>Tiến độ làm thử</span>
          <span>
            {answeredCount} / {questions.length} câu
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {questions.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIdx(idx)}
              className={`h-9 rounded-lg border text-xs font-bold cursor-pointer ${
                idx === currentIdx ? 'ring-2 ring-red-700 ring-offset-1 ' : ''
              }${
                answers[idx] !== null
                  ? 'bg-blue-100 border-blue-300 text-blue-800'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <button
          onClick={submitTrial}
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          {loading ? 'Đang chấm điểm...' : 'Nộp bài & Xem điểm'}
        </button>
      </aside>
    </div>
  );
}
