'use client';

import type { DiffPreset, OrderMode } from '@/lib/examEngine';
import type { SubjectCatalogItem } from '@/types/quiz';

interface Props {
  subject: SubjectCatalogItem;
  mode: 'exam' | 'practice' | 'custom';
  setMode: (m: 'exam' | 'practice' | 'custom') => void;
  count: number;
  setCount: (n: number) => void;
  minutes: number;
  setMinutes: (n: number) => void;
  orderMode: OrderMode;
  setOrderMode: (o: OrderMode) => void;
  preset: DiffPreset;
  setPreset: (p: DiffPreset) => void;
  customRatios: { easy: number; medium: number; hard: number };
  setCustomRatios: (r: { easy: number; medium: number; hard: number }) => void;
  shuffleOptions: boolean;
  setShuffleOptions: (b: boolean) => void;
  selectedChapters: string[];
  toggleChapter: (c: string) => void;
  toggleAllChapters: () => void;
  onStartQuick: () => void;
  onStartCustom: () => void;
}

export function ExamSetupPanel({
  subject,
  mode,
  setMode,
  count,
  setCount,
  minutes,
  setMinutes,
  orderMode,
  setOrderMode,
  preset,
  setPreset,
  customRatios,
  setCustomRatios,
  shuffleOptions,
  setShuffleOptions,
  selectedChapters,
  toggleChapter,
  toggleAllChapters,
  onStartQuick,
  onStartCustom,
}: Props) {
  return (
    <div>
      <div className="hero-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text)' }}>
              Hệ thống Luyện đề &amp; Thi thử Trắc nghiệm
            </h2>
            <p style={{ color: 'var(--text-muted)', marginTop: 4, maxWidth: 740 }}>
              {subject.description ||
                'Toàn bộ dữ liệu câu hỏi và đáp án đúng đã được chuẩn hóa, phân loại theo từng chương và 3 cấp độ nhận thức (Dễ – Trung bình – Khó).'}
            </p>
          </div>
          <button
            onClick={onStartQuick}
            disabled={subject.question_count === 0}
            className="btn btn-primary btn-lg"
          >
            ⚡ Thi thử ngay ({Math.min(50, subject.question_count)} câu / 60 phút)
          </button>
        </div>

        <div className="stats-strip">
          <div className="stat-box">
            <div className="num">{subject.question_count}</div>
            <div className="lbl">Tổng số câu hỏi</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#15803d' }}>{subject.easy_count}</div>
            <div className="lbl">Mức độ Dễ (Nhận biết)</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#d97706' }}>{subject.medium_count}</div>
            <div className="lbl">Mức độ Trung bình (Thông hiểu)</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#dc2626' }}>{subject.hard_count}</div>
            <div className="lbl">Mức độ Khó (Vận dụng)</div>
          </div>
        </div>
      </div>

      <div className="config-grid">
        <div className="card">
          <div className="card-title">⚙️ Thiết lập cấu trúc đề thi linh hoạt</div>

          <div className="mode-cards">
            {[
              { id: 'exam' as const, title: '📝 Thi thử chuẩn', desc: 'Bấm giờ đếm ngược, nộp bài chấm điểm & phân tích chi tiết.' },
              { id: 'practice' as const, title: '💡 Ôn tập tức thì', desc: 'Chọn đáp án hiện ngay kết quả đúng/sai để ghi nhớ nhanh.' },
              { id: 'custom' as const, title: '🎛️ Tùy chỉnh tự do', desc: 'Tự chọn số câu, thời gian và tỷ lệ Dễ – Trung bình – Khó.' },
            ].map((item) => (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setMode(item.id);
                  if (item.id === 'exam') {
                    setCount(Math.min(50, subject.question_count || 50));
                    setMinutes(60);
                  } else if (item.id === 'practice') {
                    setCount(Math.min(30, subject.question_count || 30));
                    setMinutes(45);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    setMode(item.id);
                  }
                }}
                className={`mode-option ${mode === item.id ? 'active' : ''}`}
              >
                <h4>{item.title}</h4>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="inpCount">Số lượng câu hỏi</label>
              <input
                id="inpCount"
                type="number"
                min={1}
                max={Math.max(1, subject.question_count)}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="field-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="inpMinutes">Thời gian làm bài (phút)</label>
              <input
                id="inpMinutes"
                type="number"
                min={1}
                max={180}
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
                className="field-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="selOrder">Thứ tự sắp xếp câu hỏi</label>
            <select
              id="selOrder"
              value={orderMode}
              onChange={(e) => setOrderMode(e.target.value as OrderMode)}
              className="field-input"
            >
              <option value="progressive">Phân tầng từ Dễ → Trung bình → Khó (Khuyên dùng)</option>
              <option value="shuffle">Xáo trộn ngẫu nhiên toàn bộ đề</option>
              <option value="chapter">Theo trình tự chương mục</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="selDiffPreset">Phân bổ độ khó</label>
            <select
              id="selDiffPreset"
              value={preset}
              onChange={(e) => setPreset(e.target.value as DiffPreset)}
              className="field-input"
            >
              <option value="balanced">Cân bằng chuẩn (40% Dễ • 40% Trung bình • 20% Khó)</option>
              <option value="foundation">Củng cố nền tảng (60% Dễ • 30% Trung bình • 10% Khó)</option>
              <option value="advanced">Nâng cao chuyên sâu (20% Dễ • 40% Trung bình • 40% Khó)</option>
              <option value="only_easy">Chỉ ôn câu Dễ</option>
              <option value="only_medium">Chỉ ôn câu Trung bình</option>
              <option value="only_hard">Chỉ ôn câu Khó</option>
              <option value="custom_ratio">Tự nhập tỷ lệ % Dễ / Trung bình / Khó</option>
            </select>
          </div>

          {preset === 'custom_ratio' && (
            <div
              className="form-row"
              style={{
                gridTemplateColumns: '1fr 1fr 1fr',
                background: '#f8fafc',
                padding: 12,
                borderRadius: 10,
                border: '1px solid var(--border)',
                marginBottom: 16,
              }}
            >
              <div>
                <label className="form-label" style={{ fontSize: '0.8rem' }}>% Dễ</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={customRatios.easy}
                  onChange={(e) => setCustomRatios({ ...customRatios, easy: Number(e.target.value) })}
                  className="field-input"
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '0.8rem' }}>% Trung bình</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={customRatios.medium}
                  onChange={(e) => setCustomRatios({ ...customRatios, medium: Number(e.target.value) })}
                  className="field-input"
                />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '0.8rem' }}>% Khó</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={customRatios.hard}
                  onChange={(e) => setCustomRatios({ ...customRatios, hard: Number(e.target.value) })}
                  className="field-input"
                />
              </div>
            </div>
          )}

          <div className="toggle-row" style={{ borderBottom: 'none' }}>
            <span>🔀 Xáo trộn thứ tự các đáp án A, B, C, D</span>
            <input
              type="checkbox"
              checked={shuffleOptions}
              onChange={(e) => setShuffleOptions(e.target.checked)}
              style={{ width: 18, height: 18, accentColor: 'var(--primary)' }}
            />
          </div>

          <div style={{ marginTop: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              onClick={onStartCustom}
              disabled={subject.question_count === 0}
              className="btn btn-primary btn-lg"
              style={{ flex: 1 }}
            >
              🚀 Bắt đầu làm bài
            </button>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>📑 Phạm vi chuyên đề</div>
            <button
              onClick={toggleAllChapters}
              className="btn btn-outline"
              style={{ padding: '5px 10px', fontSize: '0.8rem' }}
            >
              Chọn / Bỏ tất cả
            </button>
          </div>

          <div className="chapter-list">
            {subject.chapters.map((ch) => (
              <div key={ch.chapter} className="chapter-item">
                <label>
                  <input
                    type="checkbox"
                    checked={selectedChapters.includes(ch.chapter)}
                    onChange={() => toggleChapter(ch.chapter)}
                  />
                  <span>{ch.chapter}</span>
                </label>
                <span className="badge badge-gray">{ch.count} câu</span>
              </div>
            ))}
          </div>

          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 14 }}>
            💡 <strong>Mẹo phím tắt khi thi:</strong> Nhấn phím <code>1-4</code> hoặc <code>A-D</code> để chọn đáp án; phím mũi tên <code>←</code> / <code>→</code> để chuyển câu; phím <code>F</code> để cắm cờ đánh dấu.
          </p>
        </div>
      </div>
    </div>
  );
}
