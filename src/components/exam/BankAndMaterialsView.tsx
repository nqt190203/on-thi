'use client';

import { useDeferredValue, useMemo, useState } from 'react';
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
    <div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
        <button
          onClick={() => setSubTab('bank')}
          className={`btn ${subTab === 'bank' ? 'btn-primary' : 'btn-outline'}`}
        >
          📚 Ngân hàng câu hỏi ({questions.length})
        </button>
        <button
          onClick={() => setSubTab('materials')}
          className={`btn ${subTab === 'materials' ? 'btn-primary' : 'btn-outline'}`}
        >
          📄 Tài liệu ôn tập ({materials.length})
        </button>
      </div>

      {subTab === 'bank' ? (
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-title">📚 Tra cứu toàn bộ ngân hàng câu hỏi &amp; đáp án</div>

            <div className="bank-toolbar">
              <input
                type="text"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setVisibleLimit(PAGE_SIZE);
                }}
                placeholder="Nhập từ khóa câu hỏi hoặc đáp án để tìm nhanh..."
                className="field-input"
              />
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

            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Hiển thị {visibleItems.length} / {filtered.length} câu hỏi (Đáp án đúng được tô xanh)
            </div>
          </div>

          <div>
            {visibleItems.map((q, i) => {
              const diff = DIFF_LABELS[q.difficulty];
              return (
                <div key={q.id} className="bank-item">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      flexWrap: 'wrap',
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: 'var(--primary)' }}>Câu #{i + 1}</span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span className="badge badge-gray">{q.chapter}</span>
                      <span className={`badge ${DIFF_BADGE_MAP[q.difficulty]}`}>{diff.text}</span>
                    </div>
                  </div>
                  <div style={{ fontWeight: 600, color: 'var(--text)' }}>{q.question}</div>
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
            <div style={{ textAlign: 'center', paddingTop: 8 }}>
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
            <div className="card md:col-span-2" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
              Môn học này chưa có tài liệu đính kèm.
            </div>
          ) : (
            materials.map((m) => (
              <div
                key={m.id}
                className="card"
                style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--text)', marginBottom: 4 }}>
                    📄 {m.title}
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                    {m.description || 'Tài liệu ôn tập môn học'}
                  </p>
                  <span className="badge badge-gray" style={{ textTransform: 'uppercase' }}>
                    {m.file_type}
                  </span>
                </div>
                <button
                  onClick={() => openMaterial(m)}
                  className="btn btn-primary"
                  style={{ padding: '7px 12px', fontSize: '0.82rem' }}
                >
                  📥 Mở / Tải
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
