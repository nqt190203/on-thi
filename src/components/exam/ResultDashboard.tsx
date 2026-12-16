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
    <div>
      <div className="result-banner">
        <div className="score-circle">
          <div className="big">{result.score10}</div>
          <div className="sub">THANG ĐIỂM 10</div>
        </div>

        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 6 }}>{headline}</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>
            Đúng {result.correctCount}/{result.total} câu ({result.percent}%) • Thời gian làm bài:{' '}
            {result.usedMin} phút {result.usedSec} giây
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button onClick={onReviewAll} className="btn btn-primary">
              🔍 Xem lại toàn bộ bài làm
            </button>
            <button
              onClick={onReviewWrong}
              disabled={result.wrongCount === 0}
              className="btn btn-outline"
            >
              ❌ Xem các câu làm sai
            </button>
            <button
              onClick={onRetryWrong}
              disabled={result.wrongCount === 0}
              className="btn btn-success"
            >
              🔄 Làm lại các câu sai
            </button>
            <button onClick={onNewExam} className="btn btn-outline">
              🏠 Tạo đề thi mới
            </button>
          </div>
        </div>
      </div>

      <div className="breakdown-grid">
        <div className="card">
          <div className="card-title">📈 Phân tích theo mức độ khó</div>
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
          <div className="card-title">📚 Phân tích theo chuyên đề / chương</div>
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
