'use client';

import { useState } from 'react';
import { Plus, Trash2, Eye, EyeOff, Edit3 } from 'lucide-react';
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
  const [icon, setIcon] = useState('📘');
  const [description, setDescription] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setIcon('📘');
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
            icon: icon.trim() || '📚',
            description: description.trim(),
            is_published: isPublished,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingId);
        if (upErr) throw upErr;
      } else {
        const { error: inErr } = await supabase.from('subjects').insert({
          title: title.trim(),
          slug: cleanSlug,
          icon: icon.trim() || '📚',
          description: description.trim(),
          is_published: isPublished,
        });
        if (inErr) throw inErr;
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
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-6">
      <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <h3 className="font-bold text-slate-900">
          {editingId ? '✏️ Chỉnh sửa môn thi' : '➕ Thêm môn thi mới'}
        </h3>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-[1fr_80px] gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tên môn thi</label>
            <input
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!editingId) setSlug(toSlug(e.target.value));
              }}
              placeholder="VD: Tư tưởng Hồ Chí Minh"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Icon</label>
            <input
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-center"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Đường dẫn (Slug)</label>
          <input
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="tu-tuong-ho-chi-minh"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Mô tả</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả ngắn về phạm vi kiến thức..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="w-4 h-4 accent-red-700"
          />
          Hiển thị công khai trên Trang chủ
        </label>

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Đang lưu...' : editingId ? 'Cập nhật môn' : 'Tạo môn mới'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer"
            >
              Hủy
            </button>
          )}
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h3 className="font-bold text-slate-900">Danh sách môn thi ({subjects.length})</h3>
        <div className="space-y-2.5">
          {subjects.map((s) => (
            <div
              key={s.id}
              className="rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center font-bold text-red-700">
                  {s.icon}
                </span>
                <div>
                  <div className="font-bold text-sm text-slate-900">{s.title}</div>
                  <div className="text-xs text-slate-500">
                    /{s.slug} • {s.question_count} câu • {s.material_count} tài liệu
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => togglePublish(s)}
                  title={s.is_published ? 'Đang hiện (bấm để ẩn)' : 'Đang ẩn (bấm để hiện)'}
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  {s.is_published ? <Eye className="w-4 h-4 text-emerald-700" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
                </button>
                <button
                  onClick={() => startEdit(s)}
                  title="Sửa môn"
                  className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="w-4 h-4 text-blue-700" />
                </button>
                <button
                  onClick={() => handleDelete(s)}
                  title="Xóa môn"
                  className="p-2 rounded-lg border border-slate-200 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
