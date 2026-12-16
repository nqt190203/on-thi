'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { FileText, ExternalLink, Search } from 'lucide-react';
import { DIFF_LABELS, filterQuestionBank } from '@/lib/examEngine';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { MaterialItem, Question } from '@/types/quiz';

interface Props {
  questions: Question[];
  materials: MaterialItem[];
  chapters: string[];
}

const PAGE_SIZE = 30;

export function BankAndMaterialsView({ questions, materials, chapters }: Props) {
  const [subTab, setSubTab] = useState<'bank' | 'materials'>('bank');
  const [keyword, setKeyword] = useState('');
  const deferredKeyword = useDeferredValue(keyword);
  const [chapterFilter, setChapterFilter] = useState('ALL');
  const [diffFilter, setDiffFilter] = useState('ALL');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const filtered = useMemo(
    () =>
      filterQuestionBank(questions, {
        keyword: deferredKeyword,
        chapter: chapterFilter,
        difficulty: diffFilter,
      }),
    [questions, deferredKeyword, chapterFilter, diffFilter]
  );

  const visibleItems = useMemo(() => filtered.slice(0, visibleLimit), [filtered, visibleLimit]);

  async function openMaterial(m: MaterialItem) {
    if (m.file_url.startsWith('storage://') && isSupabaseConfigured()) {
      const path = m.file_url.replace('storage://', '');
      const supabase = createClient();
      const { data } = await supabase.storage.from('study-materials').createSignedUrl(path, 300);
      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
        return;
      }
    }
    window.open(m.file_url, '_blank', 'noopener,noreferrer');
  }

  const letters = ['A', 'B', 'C', 'D'];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSubTab('bank')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold border cursor-pointer ${
            subTab === 'bank'
              ? 'bg-red-700 text-white border-red-700'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          📚 Ngân hàng câu hỏi ({questions.length})
        </button>
        <button
          onClick={() => setSubTab('materials')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold border cursor-pointer ${
            subTab === 'materials'
              ? 'bg-red-700 text-white border-red-700'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          📄 Tài liệu ôn tập ({materials.length})
        </button>
      </div>

      {subTab === 'bank' ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  placeholder="Tìm từ khóa câu hỏi hoặc đáp án..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <select
                value={chapterFilter}
                onChange={(e) => {
                  setChapterFilter(e.target.value);
                  setVisibleLimit(PAGE_SIZE);
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="ALL">Tất cả các chương</option>
                {chapters.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={diffFilter}
                onChange={(e) => {
                  setDiffFilter(e.target.value);
                  setVisibleLimit(PAGE_SIZE);
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="ALL">Tất cả mức độ</option>
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </div>
            <div className="text-xs text-slate-500">
              Hiển thị {visibleItems.length} / {filtered.length} câu phù hợp (tổng {questions.length} câu — Đáp án đúng được tô xanh)
            </div>
          </div>

          <div className="space-y-3">
            {visibleItems.map((q, i) => {
              const diff = DIFF_LABELS[q.difficulty];
              return (
                <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="font-bold text-sm text-red-700">Câu #{i + 1}</span>
                    <div className="flex gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                        {q.chapter}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${diff.badgeClass}`}>
                        {diff.text}
                      </span>
                    </div>
                  </div>
                  <div className="font-semibold text-slate-900 mb-3">{q.question}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, idx) => (
                      <div
                        key={idx}
                        className={`px-3 py-2 rounded-xl border text-sm ${
                          idx === q.correct
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <strong>{letters[idx]}.</strong> {opt}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {visibleLimit < filtered.length && (
            <div className="text-center pt-2">
              <button
                onClick={() => setVisibleLimit((v) => v + PAGE_SIZE)}
                className="px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-800 cursor-pointer"
              >
                Xem thêm {Math.min(PAGE_SIZE, filtered.length - visibleLimit)} câu hỏi (còn {filtered.length - visibleLimit} câu)
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {materials.length === 0 ? (
            <div className="md:col-span-2 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500 text-sm">
              Môn học này chưa có tài liệu đính kèm.
            </div>
          ) : (
            materials.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 flex items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-red-700 shrink-0" />
                    <h3 className="font-bold text-slate-900">{m.title}</h3>
                  </div>
                  <p className="text-sm text-slate-600">{m.description || 'Tài liệu ôn tập môn học'}</p>
                  <span className="inline-block text-[11px] uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                    {m.file_type}
                  </span>
                </div>
                <button
                  onClick={() => openMaterial(m)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Mở / Tải
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
