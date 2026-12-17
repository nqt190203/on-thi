'use client';

import { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { SubjectCatalogItem } from '@/types/quiz';

interface Props {
  subjects: SubjectCatalogItem[];
  onRefresh: () => Promise<void>;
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

export function AdminSubjectsTab({ subjects, onRefresh }: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [icon, setIcon] = useState('★');
  const [description, setDescription] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setIcon('★');
    setDescription('');
    setIsPublished(true);
    setError('');
  }

  function startEdit(s: SubjectCatalogItem) {
    setEditingId(s.id);
    setTitle(s.title);
    setSlug(s.slug);
    setIcon(s.icon);
    setDescription(s.description);
    setIsPublished(s.is_published);
    setError('');
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const supabase = createClient();
      const cleanSlug = toSlug(slug || title);
      if (!cleanSlug) throw new Error('Slug không hợp lệ.');

      if (editingId) {
        const { error: upErr } = await supabase
          .from('subjects')
          .update({
            title: title.trim(),
            slug: cleanSlug,
            icon: icon.trim() || '★',
            description: description.trim(),
            is_published: isPublished,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingId);
        if (upErr) throw upErr;
      } else {
        const { data: insertedSub, error: inErr } = await supabase
          .from('subjects')
          .insert({
            title: title.trim(),
            slug: cleanSlug,
            icon: icon.trim() || '★',
            description: description.trim(),
            is_published: isPublished,
          })
          .select('id')
          .single();
        if (inErr) throw inErr;

        if (insertedSub?.id) {
          // Best-effort create default quiz for the newly created subject
          await supabase.from('quizzes').insert({
            subject_id: insertedSub.id,
            slug: 'bo-de-chuan',
            title: `Bộ đề tổng hợp - ${title.trim()}`,
            description: 'Bộ câu hỏi trắc nghiệm tổng hợp theo chương mục.',
            source_note: 'Bộ đề mặc định',
            is_published: true,
          });
        }
      }

      resetForm();
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu môn thi.');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(s: SubjectCatalogItem) {
    const supabase = createClient();
    await supabase.from('subjects').update({ is_published: !s.is_published }).eq('id', s.id);
    await onRefresh();
  }

  async function handleDelete(s: SubjectCatalogItem) {
    if (!confirm(`Xóa môn "${s.title}" sẽ xóa toàn bộ câu hỏi và tài liệu thuộc môn này. Tiếp tục?`)) {
      return;
    }
    const supabase = createClient();
    await supabase.from('subjects').delete().eq('id', s.id);
    if (editingId === s.id) resetForm();
    await onRefresh();
  }

  return (
    <div className="config-grid">
      <form onSubmit={handleSave} className="card">
        <div className="card-title">
          {editingId ? <Pencil className="w-4 h-4 text-blue-600" /> : <Plus className="w-4 h-4 text-red-600" />}
          <span>{editingId ? 'Chỉnh sửa môn thi' : 'Thêm môn thi mới'}</span>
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
          <label className="form-label">Tên môn thi</label>
          <input
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!editingId) setSlug(toSlug(e.target.value));
            }}
            placeholder="VD: Tư tưởng Hồ Chí Minh"
            className="field-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Đường dẫn (Slug)</label>
          <input
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="tu-tuong-ho-chi-minh"
            className="field-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Mô tả</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả ngắn về phạm vi kiến thức..."
            className="field-input"
          />
        </div>

        <label className="flex items-center justify-between py-2.5 mb-3 text-sm cursor-pointer">
          <span className="inline-flex items-center gap-2 font-medium text-slate-700">
            <Eye className="w-4 h-4 text-slate-500" />
            Hiển thị công khai trên Trang chủ
          </span>
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="w-4 h-4 accent-red-700"
          />
        </label>

        <div className="flex gap-2.5">
          <button type="submit" disabled={saving} className="btn btn-primary flex-1">
            {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{saving ? 'Đang lưu...' : editingId ? 'Cập nhật môn' : 'Tạo môn mới'}</span>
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
          <BookOpen className="w-4 h-4 text-red-600" />
          <span>Danh sách môn thi ({subjects.length})</span>
        </div>
        <div className="chapter-list">
          {subjects.map((s) => (
            <div key={s.id} className="chapter-item" style={{ cursor: 'default' }}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900">{s.title}</div>
                  <div className="text-xs text-slate-500">
                    /{s.slug} • {s.quiz_count} bài trắc nghiệm • {s.question_count} câu • {s.material_count} tài liệu
                  </div>
                </div>
              </div>

              <div className="flex gap-1.5">
                <button
                  onClick={() => togglePublish(s)}
                  className="btn btn-outline"
                  style={{ padding: '5px 9px', fontSize: '0.78rem' }}
                  title={s.is_published ? 'Đang hiện' : 'Đang ẩn'}
                >
                  {s.is_published ? <Eye className="w-3.5 h-3.5 text-emerald-700" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                  <span>{s.is_published ? 'Hiện' : 'Ẩn'}</span>
                </button>
                <button
                  onClick={() => startEdit(s)}
                  className="btn btn-outline"
                  style={{ padding: '5px 9px', fontSize: '0.78rem' }}
                >
                  <Pencil className="w-3.5 h-3.5 text-blue-600" />
                  <span>Sửa</span>
                </button>
                <button
                  onClick={() => handleDelete(s)}
                  className="btn btn-outline text-red-600"
                  style={{ padding: '5px 9px', fontSize: '0.78rem' }}
                  title="Xóa môn"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
