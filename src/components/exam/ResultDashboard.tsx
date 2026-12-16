'use client';

import type { GradeResult } from '@/types/quiz';

interface Props {
  result: GradeResult;
  onReviewAll: () => void;
  onReviewWrong: () => void;
  onRetryWrong: () => void;
  onNewExam: () => void;
}

export function ResultDashboard({
  result,
  onReviewAll,
  onReviewWrong,
  onRetryWrong,
  onNewExam,
}: Props) {
  const numScore = Number(result.score10);
  const headline =
    numScore >= 8.5
      ? '🎉 Xuất sắc! Bạn nắm rất vững kiến thức!'
      : numScore >= 7.0
        ? '👏 Khá tốt! Tiếp tục củng cố các câu vận dụng.'
        : numScore >= 5.0
          ? '📘 Đạt yêu cầu! Nên ôn kỹ lại các phần còn sai.'
          : '💪 Cần ôn tập thêm! Hãy xem lại đáp án chi tiết bên dưới.';

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 sm:p-8 flex flex-col md:flex-row items-center gap-7">
        <div className="w-32 h-32 rounded-full bg-red-50 border-4 border-red-700 flex flex-col items-center justify-center shrink-0">
          <div className="text-3xl font-extrabold text-red-700">{result.score10}</div>
          <div className="text-xs font-semibold text-slate-500">THANG ĐIỂM 10</div>
        </div>

        <div className="space-y-3 text-center md:text-left">
          <h2 className="text-xl font-extrabold text-slate-900">{headline}</h2>
          <p className="text-sm text-slate-600">
            Đúng {result.correctCount}/{result.total} câu ({result.percent}%) • Thời gian làm bài:{' '}
            {result.usedMin} phút {result.usedSec} giây
          </p>
          <div className="flex flex-wrap justify-center md:justify-start gap-2.5 pt-1">
            <button
              onClick={onReviewAll}
              className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-semibold cursor-pointer"
            >
              🔍 Xem lại toàn bộ bài làm
            </button>
            <button
              onClick={onReviewWrong}
              disabled={result.wrongCount === 0}
              className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-sm font-semibold cursor-pointer"
            >
              ❌ Xem các câu làm sai
            </button>
            <button
              onClick={onRetryWrong}
              disabled={result.wrongCount === 0}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-sm font-semibold cursor-pointer"
            >
              🔄 Làm lại các câu sai
            </button>
            <button
              onClick={onNewExam}
              className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
            >
              🏠 Tạo đề thi mới
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h3 className="font-bold text-slate-900">📈 Phân tích theo mức độ khó</h3>
          {Object.values(result.diffStats)
            .filter((s) => s.total > 0)
            .map((st) => {
              const pct = Math.round((st.correct / st.total) * 100);
              return (
                <div key={st.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{st.label}</span>
                    <span>
                      {st.correct}/{st.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                    <div className="h-full bg-red-700 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h3 className="font-bold text-slate-900">📚 Phân tích theo chuyên đề / chương</h3>
          {Object.entries(result.chapStats).map(([chap, st]) => {
            const pct = Math.round((st.correct / st.total) * 100);
            return (
              <div key={chap} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>{chap}</span>
                  <span>
                    {st.correct}/{st.total} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div className="h-full bg-red-700 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
