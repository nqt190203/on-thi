'use client';

import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  Play,
  SlidersHorizontal,
  Wand2,
  Zap,
} from 'lucide-react';
import type { DiffPreset, OrderMode } from '@/lib/examEngine';
import type { QuizItem } from '@/types/quiz';

export interface StartExamPayload {
  mode: 'exam' | 'practice' | 'custom';
  selectedChapters: string[];
  requestedCount: number;
  minutes: number;
  orderMode: OrderMode;
  preset: DiffPreset;
  shuffleOptions: boolean;
}

interface Props {
  quiz: QuizItem;
  onStartExam: (payload: StartExamPayload) => void;
}

export function getPresetMinutes(count: number): number {
  if (count === 10) return 5;
  if (count === 20) return 10;
  if (count === 30) return 15;
  if (count === 50) return 60;
  if (count < 10) return 5;
  if (count < 20) return 10;
  if (count < 30) return 15;
  if (count < 50) return Math.max(15, Math.ceil(count * 0.6));
  return Math.max(60, Math.ceil(count * 1.2));
}

export function ExamSetupPanel({ quiz, onStartExam }: Props) {
  const allChapters = quiz.chapters.map((c) => c.chapter);
  const stdCount = Math.min(50, Math.max(1, quiz.question_count));
  const stdMinutes = getPresetMinutes(stdCount);

  // Card 1: Thi thử Tiêu chuẩn
  const [stdOrder, setStdOrder] = useState<OrderMode>('progressive');

  // Card 2: Ôn tập nhanh (Tức thì)
  const [pracChapter, setPracChapter] = useState<string>('ALL');
  const [pracPreset, setPracPreset] = useState<DiffPreset>('all_random');
  const [pracCount, setPracCount] = useState<number>(20);

  // Card 3: Tùy chỉnh bộ đề thi
  const [custChapter, setCustChapter] = useState<string>('ALL');
  const [custPreset, setCustPreset] = useState<DiffPreset>('all_random');
  const [custCombo, setCustCombo] = useState<string>('50-60');
  const [custShuffleQuestions, setCustShuffleQuestions] = useState<boolean>(true);
  const [custShuffleOptions, setCustShuffleOptions] = useState<boolean>(true);

  const disabled = quiz.question_count === 0;
  const showAllOption =
    quiz.question_count > 0 && ![10, 20, 30, 50].includes(quiz.question_count);
  const allCustomMinutes = getPresetMinutes(quiz.question_count);

  return (
    <div className="space-y-6">
      {/* 3-Card Setup matching Gemini Web Canvas UI/UX */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* CARD 1: THI THỬ TIÊU CHUẨN */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm p-6 flex flex-col justify-between gap-5">
          <div className="absolute top-0 right-0 bg-[#b91c1c] text-white text-[11px] font-bold tracking-wide uppercase px-3.5 py-1 rounded-bl-xl">
            KHUYÊN DÙNG
          </div>

          <div className="space-y-4">
            <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 text-[#b91c1c] flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">Thi thử Tiêu chuẩn</h3>
              <p className="text-sm text-slate-500 mt-1">
                Mô phỏng cấu trúc đề thi thật kết thúc học phần.
              </p>
            </div>

            <div className="space-y-2.5 text-sm text-slate-700 pt-1">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#b91c1c] shrink-0" />
                <span>
                  <strong>{stdCount} câu hỏi</strong> ngẫu nhiên toàn bộ chương trình
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#b91c1c] shrink-0" />
                <span>
                  Thời gian làm bài: <strong>{stdMinutes} phút</strong>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-[#b91c1c] shrink-0" />
                <span>
                  Phân tầng: <strong>40% Dễ - 40% TB - 20% Khó</strong>
                </span>
              </div>
            </div>

            <div className="pt-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Thứ tự sắp xếp câu hỏi:
              </label>
              <select
                value={stdOrder}
                onChange={(e) => setStdOrder(e.target.value as OrderMode)}
                className="field-input"
              >
                <option value="progressive">Tăng dần độ khó (Dễ → Trung bình → Khó)</option>
                <option value="shuffle">Xáo trộn ngẫu nhiên toàn bộ đề</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onStartExam({
                mode: 'exam',
                selectedChapters: allChapters,
                requestedCount: stdCount,
                minutes: stdMinutes,
                orderMode: stdOrder,
                preset: 'balanced',
                shuffleOptions: true,
              })
            }
            className="w-full py-3 px-4 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-sm cursor-pointer"
          >
            <span>Bắt đầu Thi thử ({stdCount} câu)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* CARD 2: ÔN TẬP NHANH (TỨC THÌ) */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-100 text-amber-700 flex items-center justify-center">
              <Zap className="w-5 h-5 fill-current" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">Ôn tập nhanh (Tức thì)</h3>
              <p className="text-sm text-slate-500 mt-1">
                Chọn đáp án nào hiển thị ngay kết quả đúng/sai và giải thích kiến thức.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Chọn chuyên đề / Chương:
                </label>
                <select
                  value={pracChapter}
                  onChange={(e) => setPracChapter(e.target.value)}
                  className="field-input"
                >
                  <option value="ALL">Tất cả các chương ({quiz.question_count} câu)</option>
                  {quiz.chapters.map((ch) => (
                    <option key={ch.chapter} value={ch.chapter}>
                      {ch.chapter} ({ch.count} câu)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Mức độ khó:
                  </label>
                  <select
                    value={pracPreset}
                    onChange={(e) => setPracPreset(e.target.value as DiffPreset)}
                    className="field-input"
                  >
                    <option value="all_random">Tất cả mức độ</option>
                    <option value="only_easy">Dễ</option>
                    <option value="only_medium">Trung bình</option>
                    <option value="only_hard">Khó</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Số lượng câu:
                  </label>
                  <select
                    value={pracCount}
                    onChange={(e) => setPracCount(Number(e.target.value))}
                    className="field-input"
                  >
                    <option value={10}>10 câu (5 phút)</option>
                    <option value={20}>20 câu (10 phút)</option>
                    <option value={30}>30 câu (15 phút)</option>
                    <option value={50}>50 câu (60 phút)</option>
                    {showAllOption && (
                      <option value={quiz.question_count}>
                        Tất cả ({quiz.question_count} câu / {allCustomMinutes} phút)
                      </option>
                    )}
                  </select>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onStartExam({
                mode: 'practice',
                selectedChapters: pracChapter === 'ALL' ? allChapters : [pracChapter],
                requestedCount: pracCount,
                minutes: getPresetMinutes(pracCount),
                orderMode: 'shuffle',
                preset: pracPreset,
                shuffleOptions: true,
              })
            }
            className="w-full py-3 px-4 rounded-xl bg-[#d97706] hover:bg-[#b45309] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-sm cursor-pointer"
          >
            <span>Luyện tập ngay</span>
            <Play className="w-4 h-4 fill-current" />
          </button>
        </div>

        {/* CARD 3: TÙY CHỈNH BỘ ĐỀ THI */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
              <SlidersHorizontal className="w-5 h-5" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">Tùy chỉnh bộ đề thi</h3>
              <p className="text-sm text-slate-500 mt-1">
                Thiết kế đề kiểm tra theo từng chương, độ khó, thời gian và đảo đáp án.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Phạm vi Chương:
                </label>
                <select
                  value={custChapter}
                  onChange={(e) => setCustChapter(e.target.value)}
                  className="field-input"
                >
                  <option value="ALL">Tất cả các chương ({quiz.question_count} câu)</option>
                  {quiz.chapters.map((ch) => (
                    <option key={ch.chapter} value={ch.chapter}>
                      {ch.chapter} ({ch.count} câu)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Độ khó:
                  </label>
                  <select
                    value={custPreset}
                    onChange={(e) => setCustPreset(e.target.value as DiffPreset)}
                    className="field-input"
                  >
                    <option value="all_random">Tất cả</option>
                    <option value="balanced">Phân tầng 40-40-20</option>
                    <option value="foundation">Nền tảng 60-30-10</option>
                    <option value="advanced">Nâng cao 20-40-40</option>
                    <option value="only_easy">Chỉ câu Dễ</option>
                    <option value="only_medium">Chỉ câu Trung bình</option>
                    <option value="only_hard">Chỉ câu Khó</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Số câu / Thời gian:
                  </label>
                  <select
                    value={custCombo}
                    onChange={(e) => setCustCombo(e.target.value)}
                    className="field-input"
                  >
                    <option value="10-5">10 câu / 5 phút</option>
                    <option value="20-10">20 câu / 10 phút</option>
                    <option value="30-15">30 câu / 15 phút</option>
                    <option value="50-60">50 câu / 60 phút</option>
                    {showAllOption && (
                      <option value={`${quiz.question_count}-${allCustomMinutes}`}>
                        Tất cả ({quiz.question_count} câu) / {allCustomMinutes} phút
                      </option>
                    )}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1 text-xs sm:text-sm text-slate-700">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={custShuffleQuestions}
                    onChange={(e) => setCustShuffleQuestions(e.target.checked)}
                    className="w-4 h-4 accent-blue-600 rounded"
                  />
                  <span>Đảo thứ tự câu</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={custShuffleOptions}
                    onChange={(e) => setCustShuffleOptions(e.target.checked)}
                    className="w-4 h-4 accent-blue-600 rounded"
                  />
                  <span>Đảo đáp án A/B/C/D</span>
                </label>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              const [cStr, mStr] = custCombo.split('-');
              const requestedCount = Math.max(1, Number(cStr) || 50);
              const minutes = Math.max(1, Number(mStr) || 60);
              onStartExam({
                mode: 'custom',
                selectedChapters: custChapter === 'ALL' ? allChapters : [custChapter],
                requestedCount,
                minutes,
                orderMode: custShuffleQuestions ? 'shuffle' : 'chapter',
                preset: custPreset,
                shuffleOptions: custShuffleOptions,
              });
            }}
            className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition shadow-sm cursor-pointer"
          >
            <span>Tạo đề &amp; Bắt đầu thi</span>
            <Wand2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Keyboard Shortcuts Footer (without difficulty counts) */}
      <div className="card" style={{ padding: '16px 22px' }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-slate-700">
            <strong>Bộ đề đang chọn:</strong>{' '}
            <span className="font-semibold text-slate-900">{quiz.title}</span>{' '}
            <span className="text-slate-500">({quiz.question_count} câu hỏi)</span>
          </div>
          <p className="text-xs text-slate-500">
            <strong>Phím tắt khi thi:</strong> <code>1-4</code> hoặc <code>A-D</code> chọn đáp án •{' '}
            <code>←</code> / <code>→</code> chuyển câu • <code>F</code> cắm cờ đánh dấu.
          </p>
        </div>
      </div>
    </div>
  );
}
