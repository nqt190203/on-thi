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
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Hệ thống Luyện đề & Thi thử: {subject.title}
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              {subject.description ||
                'Ngân hàng câu hỏi phân loại theo chương và 3 cấp độ nhận thức (Dễ – Trung bình – Khó).'}
            </p>
          </div>
          <button
            onClick={onStartQuick}
            disabled={subject.question_count === 0}
            className="px-5 py-3 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-semibold text-sm shadow-sm cursor-pointer"
          >
            ⚡ Thi thử ngay ({Math.min(50, subject.question_count)} câu / 60 phút)
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-2xl font-extrabold text-red-700">{subject.question_count}</div>
            <div className="text-xs text-slate-600">Tổng số câu hỏi</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-2xl font-extrabold text-emerald-700">{subject.easy_count}</div>
            <div className="text-xs text-slate-600">Mức độ Dễ</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-2xl font-extrabold text-amber-600">{subject.medium_count}</div>
            <div className="text-xs text-slate-600">Mức độ Trung bình</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-2xl font-extrabold text-red-600">{subject.hard_count}</div>
            <div className="text-xs text-slate-600">Mức độ Khó</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_0.95fr] gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 space-y-4">
          <h3 className="font-bold text-base text-slate-900">⚙️ Thiết lập cấu trúc đề thi linh hoạt</h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: 'exam' as const, title: '📝 Thi thử chuẩn', desc: 'Bấm giờ đếm ngược, nộp bài chấm điểm chi tiết.' },
              { id: 'practice' as const, title: '💡 Ôn tập tức thì', desc: 'Chọn đáp án hiện ngay kết quả đúng/sai.' },
              { id: 'custom' as const, title: '🎛️ Tùy chỉnh tự do', desc: 'Tự chọn số câu, thời gian và tỷ lệ độ khó.' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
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
                className={`text-left rounded-xl border-2 p-3.5 transition cursor-pointer ${
                  mode === item.id
                    ? 'border-red-700 bg-red-50'
                    : 'border-slate-200 bg-white hover:border-red-300'
                }`}
              >
                <div className={`font-bold text-sm ${mode === item.id ? 'text-red-800' : 'text-slate-900'}`}>
                  {item.title}
                </div>
                <div className="text-xs text-slate-600 mt-1">{item.desc}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Số lượng câu hỏi</label>
              <input
                type="number"
                min={1}
                max={Math.max(1, subject.question_count)}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Thời gian (phút)</label>
              <input
                type="number"
                min={1}
                max={180}
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Thứ tự sắp xếp câu hỏi</label>
            <select
              value={orderMode}
              onChange={(e) => setOrderMode(e.target.value as OrderMode)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
            >
              <option value="progressive">Phân tầng từ Dễ → Trung bình → Khó (Khuyên dùng)</option>
              <option value="shuffle">Xáo trộn ngẫu nhiên toàn bộ đề</option>
              <option value="chapter">Theo trình tự chương mục</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phân bổ độ khó</label>
            <select
              value={preset}
              onChange={(e) => setPreset(e.target.value as DiffPreset)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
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
            <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <label className="block text-xs font-semibold mb-1">% Dễ</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={customRatios.easy}
                  onChange={(e) => setCustomRatios({ ...customRatios, easy: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">% Trung bình</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={customRatios.medium}
                  onChange={(e) => setCustomRatios({ ...customRatios, medium: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">% Khó</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={customRatios.hard}
                  onChange={(e) => setCustomRatios({ ...customRatios, hard: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm bg-white"
                />
              </div>
            </div>
          )}

          <label className="flex items-center justify-between py-2 text-sm cursor-pointer">
            <span>🔀 Xáo trộn thứ tự các đáp án A, B, C, D</span>
            <input
              type="checkbox"
              checked={shuffleOptions}
              onChange={(e) => setShuffleOptions(e.target.checked)}
              className="w-4 h-4 accent-red-700"
            />
          </label>

          <button
            onClick={onStartCustom}
            disabled={subject.question_count === 0}
            className="w-full py-3 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white font-semibold text-sm cursor-pointer"
          >
            🚀 Bắt đầu làm bài
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">📑 Phạm vi chuyên đề</h3>
              <button
                onClick={toggleAllChapters}
                className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Chọn / Bỏ tất cả
              </button>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {subject.chapters.map((ch) => (
                <label
                  key={ch.chapter}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-sm"
                >
                  <span className="flex items-center gap-2.5 font-medium text-slate-800">
                    <input
                      type="checkbox"
                      checked={selectedChapters.includes(ch.chapter)}
                      onChange={() => toggleChapter(ch.chapter)}
                      className="w-4 h-4 accent-red-700"
                    />
                    {ch.chapter}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                    {ch.count} câu
                  </span>
                </label>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-500">
            💡 <strong>Mẹo phím tắt:</strong> Nhấn phím <code>1-4</code> hoặc <code>A-D</code> chọn đáp án;{' '}
            <code>←</code> / <code>→</code> chuyển câu; <code>F</code> cắm cờ đánh dấu.
          </p>
        </div>
      </div>
    </div>
  );
}
