'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { QuizItem, SubjectCatalogItem } from '@/types/quiz';

interface Props {
  subjects: SubjectCatalogItem[];
  onRefreshCatalog: () => Promise<void>;
}

function toSlug(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function AdminQuizzesTab({ subjects, onRefreshCatalog }: Props) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [migrationNeeded, setMigrationNeeded] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [sourceNote, setSourceNote] = useState('');
  const [description, setDescription] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const selectedSubject = subjects.find((s) => s.id === subjectId) ?? null;

  const loadQuizzes = useCallback(async (sid: string, subjectSlug?: string) => {
    if (!sid || !subjectSlug) return;
    setLoading(true);
    setMigrationNeeded(false);
    const supabase = createClient();
    const { data, error: rpcErr } = await supabase.rpc('get_subject_quizzes', {
      p_slug: subjectSlug,
    });
    if (rpcErr) {
      setMigrationNeeded(true);
      setQuizzes([]);
    } else {
      setQuizzes(
        ((data as Array<Record<string, unknown>> | null) ?? []).map((row) => ({
          id: String(row.id),
          subject_id: String(row.subject_id),
          slug: String(row.slug),
          title: String(row.title),
          description: String(row.description ?? ''),
          source_note: String(row.source_note ?? ''),
          is_published: Boolean(row.is_published),
          question_count: Number(row.question_count ?? 0),
          chapters: Array.isArray(row.chapters) ? (row.chapters as QuizItem['chapters']) : [],
        }))
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!subjectId && subjects[0]) setSubjectId(subjects[0].id);
  }, [subjectId, subjects]);

  useEffect(() => {
    if (selectedSubject) {
      void loadQuizzes(selectedSubject.id, selectedSubject.slug);
    }
  }, [selectedSubject, loadQuizzes]);

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setSourceNote('');
    setDescription('');
    setIsPublished(true);
    setError('');
  }

  function startEdit(q: QuizItem) {
    setEditingId(q.id);
    setTitle(q.title);
    setSlug(q.slug);
    setSourceNote(q.source_note);
    setDescription(q.description);
    setIsPublished(q.is_published);
    setError('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectId || !selectedSubject) return;
    setSaving(true);
    setError('');
    try {
      const supabase = createClient();
      const cleanSlug = toSlug(slug || title);
      if (!cleanSlug) throw new Error('Slug bài trắc nghiệm không hợp lệ.');

      if (editingId) {
        const { error: upErr } = await supabase
          .from('quizzes')
          .update({
            title: title.trim(),
            slug: cleanSlug,
            source_note: sourceNote.trim(),
            description: description.trim(),
            is_published: isPublished,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingId);
        if (upErr) throw upErr;
      } else {
        const { error: inErr } = await supabase.from('quizzes').insert({
          subject_id: subjectId,
          title: title.trim(),
          slug: cleanSlug,
          source_note: sourceNote.trim(),
          description: description.trim(),
          is_published: isPublished,
        });
        if (inErr) throw inErr;
      }

      resetForm();
      await Promise.all([
        loadQuizzes(selectedSubject.id, selectedSubject.slug),
        onRefreshCatalog(),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu bài trắc nghiệm.');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(q: QuizItem) {
    if (!selectedSubject) return;
    const supabase = createClient();
    await supabase.from('quizzes').update({ is_published: !q.is_published }).eq('id', q.id);
    await Promise.all([
      loadQuizzes(selectedSubject.id, selectedSubject.slug),
      onRefreshCatalog(),
    ]);
  }

  async function handleDelete(q: QuizItem) {
    if (!selectedSubject) return;
    if (!confirm(`Xóa bài trắc nghiệm "${q.title}" sẽ xóa toàn bộ câu hỏi thuộc bài này. Tiếp tục?`)) {
      return;
    }
    const supabase = createClient();
    await supabase.from('quizzes').delete().eq('id', q.id);
    if (editingId === q.id) resetForm();
    await Promise.all([
      loadQuizzes(selectedSubject.id, selectedSubject.slug),
      onRefreshCatalog(),
    ]);
  }

  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="form-label" style={{ marginBottom: 0 }}>
            Chọn môn học:
          </label>
          <select
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              resetForm();
            }}
            className="field-input"
            style={{ width: 'auto', minWidth: 280 }}
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.quiz_count} bài trắc nghiệm)
              </option>
            ))}
          </select>
        </div>
      </div>

      {migrationNeeded && (
        <div className="notice-banner notice-banner-warn">
          Database Supabase chưa cập nhật bảng <code>quizzes</code>. Vui lòng chạy file{' '}
          <code>supabase/migration_quizzes_and_cleanup.sql</code> trong Supabase SQL Editor để bật quản lý nhiều bài trắc nghiệm.
        </div>
      )}

      <div className="config-grid">
        <form onSubmit={handleSave} className="card">
          <div className="card-title">
            {editingId ? <Pencil className="w-4 h-4 text-blue-600" /> : <Plus className="w-4 h-4 text-red-600" />}
            <span>{editingId ? 'Chỉnh sửa bài trắc nghiệm' : 'Thêm bài trắc nghiệm mới'}</span>
          </div>

          {error && (
            <div className="notice-banner notice-banner-primary mb-4">
              <span className="inline-flex items-center gap-2 text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </span>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Tên bài trắc nghiệm</label>
            <input
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!editingId) setSlug(toSlug(e.target.value));
              }}
              placeholder="VD: Bộ đề Ôn tập Nguồn Thầy A (200 câu)"
              className="field-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Đường dẫn (Slug trong môn)</label>
            <input
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="bo-de-nguon-thay-a"
              className="field-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Nguồn tài liệu / Ghi chú nguồn đề</label>
            <input
              value={sourceNote}
              onChange={(e) => setSourceNote(e.target.value)}
              placeholder="VD: Đề cương Bộ môn / Tài liệu K67 / Nguồn sinh viên"
              className="field-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Mô tả ngắn</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả phạm vi câu hỏi trong bài trắc nghiệm này..."
              className="field-input"
            />
          </div>

          <label className="flex items-center justify-between py-2.5 mb-3 text-sm cursor-pointer">
            <span className="inline-flex items-center gap-2 font-medium text-slate-700">
              <Eye className="w-4 h-4 text-slate-500" />
              Hiển thị bài trắc nghiệm cho người học
            </span>
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="w-4 h-4 accent-red-700"
            />
          </label>

          <div className="flex gap-2.5">
            <button type="submit" disabled={saving || migrationNeeded} className="btn btn-primary flex-1">
              {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{saving ? 'Đang lưu...' : editingId ? 'Cập nhật bài thi' : 'Tạo bài trắc nghiệm'}</span>
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className="btn btn-outline">
                Hủy
              </button>
            )}
          </div>
        </form>

        <div className="card">
          <div className="card-title">
            <Layers className="w-4 h-4 text-red-600" />
            <span>
              Bài trắc nghiệm của môn ({quizzes.length})
            </span>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Đang tải danh sách bài trắc nghiệm...</p>
          ) : quizzes.length === 0 ? (
            <p className="text-sm text-slate-500">
              Môn học này chưa có bài trắc nghiệm nào. Hãy tạo bài trắc nghiệm ở biểu mẫu bên trái trước khi import câu hỏi.
            </p>
          ) : (
            <div className="chapter-list">
              {quizzes.map((qz) => (
                <div key={qz.id} className="chapter-item" style={{ cursor: 'default' }}>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-sm text-slate-900">{qz.title}</div>
                      <div className="text-xs text-slate-500">
                        ?quiz={qz.slug} • {qz.question_count} câu
                        {qz.source_note ? ` • Nguồn: ${qz.source_note}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      onClick={() => togglePublish(qz)}
                      className="btn btn-outline"
                      style={{ padding: '5px 9px', fontSize: '0.78rem' }}
                      title={qz.is_published ? 'Đang hiện' : 'Đang ẩn'}
                    >
                      {qz.is_published ? (
                        <Eye className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      <span>{qz.is_published ? 'Hiện' : 'Ẩn'}</span>
                    </button>
                    <button
                      onClick={() => startEdit(qz)}
                      className="btn btn-outline"
                      style={{ padding: '5px 9px', fontSize: '0.78rem' }}
                    >
                      <Pencil className="w-3.5 h-3.5 text-blue-600" />
                      <span>Sửa</span>
                    </button>
                    <button
                      onClick={() => handleDelete(qz)}
                      className="btn btn-outline text-red-600"
                      style={{ padding: '5px 9px', fontSize: '0.78rem' }}
                      title="Xóa bài trắc nghiệm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
