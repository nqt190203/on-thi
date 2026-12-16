'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { BookOpen, ExternalLink, FileText, Library, Search } from 'lucide-react';
import { DIFF_LABELS, filterQuestionBank } from '@/lib/examEngine';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { MaterialItem, Question } from '@/types/quiz';

interface Props {
  questions: Question[];
  materials: MaterialItem[];
  chapters: string[];
}

const PAGE_SIZE = 30;

const DIFF_BADGE_MAP = {
  easy: 'badge-easy',
  medium: 'badge-medium',
  hard: 'badge-hard',
} as const;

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
      <div className="flex flex-wrap gap-2.5">
        <button
          onClick={() => setSubTab('bank')}
          className={`btn ${subTab === 'bank' ? 'btn-primary' : 'btn-outline'}`}
        >
          <Library className="w-4 h-4" />
          <span>Ngân hàng câu hỏi ({questions.length})</span>
        </button>
        <button
          onClick={() => setSubTab('materials')}
          className={`btn ${subTab === 'materials' ? 'btn-primary' : 'btn-outline'}`}
        >
          <FileText className="w-4 h-4" />
          <span>Tài liệu ôn tập ({materials.length})</span>
        </button>
      </div>

      {subTab === 'bank' ? (
        <div className="space-y-4">
          <div className="card">
            <div className="card-title">
              <BookOpen className="w-4 h-4 text-red-600" />
              <span>Tra cứu toàn bộ ngân hàng câu hỏi &amp; đáp án</span>
            </div>

            <div className="bank-toolbar">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  placeholder="Nhập từ khóa câu hỏi hoặc đáp án để tìm nhanh..."
                  className="field-input"
                  style={{ paddingLeft: 34 }}
                />
              </div>
              <select
                value={chapterFilter}
                onChange={(e) => {
                  setChapterFilter(e.target.value);
                  setVisibleLimit(PAGE_SIZE);
                }}
                className="field-input"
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
                className="field-input"
              >
                <option value="ALL">Tất cả mức độ</option>
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </div>

            <div className="text-xs text-slate-500">
              Hiển thị {visibleItems.length} / {filtered.length} câu hỏi (Đáp án đúng được tô xanh)
            </div>
          </div>

          <div>
            {visibleItems.map((q, i) => {
              const diff = DIFF_LABELS[q.difficulty];
              return (
                <div key={q.id} className="bank-item">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="font-bold text-sm text-red-700">Câu #{i + 1}</span>
                    <div className="flex gap-1.5">
                      <span className="badge badge-gray">{q.chapter}</span>
                      <span className={`badge ${DIFF_BADGE_MAP[q.difficulty]}`}>{diff.text}</span>
                    </div>
                  </div>
                  <div className="font-semibold text-slate-900">{q.question}</div>
                  <div className="bank-opts">
                    {q.options.map((opt, idx) => (
                      <div key={idx} className={`bank-opt ${idx === q.correct ? 'is-ans' : ''}`}>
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
                className="btn btn-outline"
              >
                Xem thêm {Math.min(PAGE_SIZE, filtered.length - visibleLimit)} câu hỏi (còn{' '}
                {filtered.length - visibleLimit} câu)
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {materials.length === 0 ? (
            <div className="card md:col-span-2 text-center text-slate-500 text-sm">
              Môn học này chưa có tài liệu đính kèm.
            </div>
          ) : (
            materials.map((m) => (
              <div
                key={m.id}
                className="card flex items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 mb-1">{m.title}</div>
                    <p className="text-xs sm:text-sm text-slate-500 mb-2">
                      {m.description || 'Tài liệu ôn tập môn học'}
                    </p>
                    <span className="badge badge-gray uppercase">{m.file_type}</span>
                  </div>
                </div>
                <button
                  onClick={() => openMaterial(m)}
                  className="btn btn-primary shrink-0"
                  style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                >
                  <span>Mở / Tải</span>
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
