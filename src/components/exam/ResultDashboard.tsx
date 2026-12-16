'use client';

import {
  BarChart3,
  BookOpen,
  Eye,
  Home,
  RotateCcw,
  XCircle,
} from 'lucide-react';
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
      ? 'Xuất sắc! Bạn nắm rất vững kiến thức!'
      : numScore >= 7.0
        ? 'Khá tốt! Tiếp tục củng cố các câu vận dụng.'
        : numScore >= 5.0
          ? 'Đạt yêu cầu! Nên ôn kỹ lại các phần còn sai.'
          : 'Cần ôn tập thêm! Hãy xem lại đáp án chi tiết bên dưới.';

  return (
    <div>
      <div className="result-banner">
        <div className="score-circle">
          <div className="big">{result.score10}</div>
          <div className="sub">THANG ĐIỂM 10</div>
        </div>

        <div>
          <h2 className="text-xl font-extrabold text-slate-900 mb-1.5">{headline}</h2>
          <p className="text-sm text-slate-600 mb-4">
            Đúng {result.correctCount}/{result.total} câu ({result.percent}%) • Thời gian làm bài:{' '}
            {result.usedMin} phút {result.usedSec} giây
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button onClick={onReviewAll} className="btn btn-primary">
              <Eye className="w-4 h-4" />
              <span>Xem lại toàn bộ bài làm</span>
            </button>
            <button
              onClick={onReviewWrong}
              disabled={result.wrongCount === 0}
              className="btn btn-outline"
            >
              <XCircle className="w-4 h-4 text-red-600" />
              <span>Xem các câu làm sai</span>
            </button>
            <button
              onClick={onRetryWrong}
              disabled={result.wrongCount === 0}
              className="btn btn-success"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Làm lại các câu sai</span>
            </button>
            <button onClick={onNewExam} className="btn btn-outline">
              <Home className="w-4 h-4" />
              <span>Tạo đề thi mới</span>
            </button>
          </div>
        </div>
      </div>

      <div className="breakdown-grid">
        <div className="card">
          <div className="card-title">
            <BarChart3 className="w-4 h-4 text-red-600" />
            <span>Phân tích theo mức độ khó</span>
          </div>
          {Object.values(result.diffStats)
            .filter((s) => s.total > 0)
            .map((st) => {
              const pct = Math.round((st.correct / st.total) * 100);
              return (
                <div key={st.label} className="bar-row">
                  <div className="bar-head">
                    <span>{st.label}</span>
                    <span>
                      {st.correct}/{st.total} ({pct}%)
                    </span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
        </div>

        <div className="card">
          <div className="card-title">
            <BookOpen className="w-4 h-4 text-red-600" />
            <span>Phân tích theo chuyên đề / chương</span>
          </div>
          {Object.entries(result.chapStats).map(([chap, st]) => {
            const pct = Math.round((st.correct / st.total) * 100);
            return (
              <div key={chap} className="bar-row">
                <div className="bar-head">
                  <span>{chap}</span>
                  <span>
                    {st.correct}/{st.total} ({pct}%)
                  </span>
                </div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
