'use client';

import { useState } from 'react';
import Link from 'next/link';
import { DIFF_LABELS } from '@/lib/examEngine';
import type { SubjectCatalogItem, TrialGradeResult, TrialQuestion } from '@/types/quiz';

interface Props {
  subject: SubjectCatalogItem;
}

const DIFF_BADGE_MAP = {
  easy: 'badge-easy',
  medium: 'badge-medium',
  hard: 'badge-hard',
} as const;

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
      <div className="result-banner" style={{ maxWidth: 760, margin: '0 auto' }}>
        <div className="score-circle">
          <div className="big">{result.score10}</div>
          <div className="sub">THANG ĐIỂM 10</div>
        </div>

        <div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 6 }}>
            📝 Kết quả làm thử ({result.correctCount}/{result.total} câu)
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: 14 }}>
            Bạn trả lời đúng <strong>{result.correctCount}/{result.total}</strong> câu ({result.percent}%).
          </p>

          <div className="notice-banner notice-banner-warn" style={{ marginBottom: 16 }}>
            <span>
              🔒 <strong>Chế độ Khách chỉ hiển thị điểm tổng:</strong> Để xem chi tiết đáp án đúng/sai từng câu, thi 50 câu/60 phút, tra cứu ngân hàng câu hỏi và tải tài liệu, vui lòng đăng nhập tài khoản miễn phí.
            </span>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link href={`/auth?next=/subjects/${subject.slug}`} className="btn btn-primary">
              🔐 Đăng nhập / Đăng ký để xem đáp án
            </Link>
            <button
              onClick={() => {
                setQuestions([]);
                setResult(null);
              }}
              className="btn btn-outline"
            >
              🔄 Làm thử lượt khác
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="config-grid">
        <div className="card">
          <div className="card-title">⚡ Làm thử nhanh (Chế độ Khách)</div>
          <p style={{ fontSize: '0.92rem', color: 'var(--text-muted)', marginBottom: 18 }}>
            Chọn từ <strong>5 đến 10 câu</strong> ngẫu nhiên của môn <strong>{subject.title}</strong> để trải nghiệm giao diện phòng thi. Sau khi nộp bài, hệ thống chỉ hiển thị tổng điểm (không hiển thị đáp án chi tiết).
          </p>

          {error && (
            <div className="notice-banner notice-banner-primary" style={{ marginBottom: 16 }}>
              ❌ {error}
            </div>
          )}

          <div className="form-group">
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

          <button
            onClick={startTrial}
            disabled={loading || subject.question_count === 0}
            className="btn btn-primary btn-lg"
            style={{ width: '100%' }}
          >
            {loading ? '⏳ Đang tạo đề làm thử...' : `🚀 Bắt đầu làm thử ${trialCount} câu`}
          </button>
        </div>

        <div className="card" style={{ background: 'var(--primary-light)', borderColor: 'var(--primary-border)' }}>
          <div className="card-title" style={{ color: 'var(--primary-dark)' }}>
            🔐 Mở khóa toàn bộ môn học
          </div>
          <p style={{ fontSize: '0.9rem', color: '#7f1d1d', marginBottom: 14 }}>
            Đăng ký tài khoản miễn phí để mở khóa đầy đủ tính năng:
          </p>
          <ul style={{ fontSize: '0.88rem', color: '#7f1d1d', paddingLeft: 18, marginBottom: 20, lineHeight: 1.8 }}>
            <li>Thi thử full {subject.question_count} câu hỏi phân tầng Dễ → Khó</li>
            <li>Xem chi tiết đáp án đúng/sai &amp; làm lại các câu sai</li>
            <li>Tra cứu toàn bộ ngân hàng câu hỏi &amp; tài liệu ôn tập</li>
            <li>Lưu lịch sử &amp; biểu đồ phân tích theo chương</li>
          </ul>
          <Link href={`/auth?next=/subjects/${subject.slug}`} className="btn btn-primary" style={{ width: '100%' }}>
            🔐 Đăng nhập / Đăng ký ngay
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

          <div className="q-text">{q.question}</div>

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
              ← Câu trước
            </button>
            <button
              disabled={currentIdx === questions.length - 1}
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              className="btn btn-primary"
            >
              Câu tiếp theo →
            </button>
          </div>
        </div>
      </div>

      <aside className="sidebar-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.85rem',
            fontWeight: 600,
            marginBottom: 10,
          }}
        >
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
          className="btn btn-success"
          style={{ width: '100%', padding: 11 }}
        >
          {loading ? '⏳ Đang chấm điểm...' : '✅ Nộp bài & Xem điểm'}
        </button>
      </aside>
    </div>
  );
}
