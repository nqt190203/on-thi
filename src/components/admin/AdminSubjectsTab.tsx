'use client';

import { useState } from 'react';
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
  const [icon, setIcon] = useState('📚');
  const [description, setDescription] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function resetForm() {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setIcon('📚');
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
    <div className="config-grid">
      <form onSubmit={handleSave} className="card">
        <div className="card-title">
          {editingId ? '✏️ Chỉnh sửa môn thi' : '➕ Thêm môn thi mới'}
        </div>

        {error && (
          <div className="notice-banner notice-banner-primary" style={{ marginBottom: 14 }}>
            ❌ {error}
          </div>
        )}

        <div className="form-row" style={{ gridTemplateColumns: '1fr 90px' }}>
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
            <label className="form-label">Icon</label>
            <input
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className="field-input"
              style={{ textAlign: 'center' }}
            />
          </div>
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

        <div className="toggle-row" style={{ borderBottom: 'none', marginBottom: 12 }}>
          <span>👁️ Hiển thị công khai trên Trang chủ</span>
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            style={{ width: 18, height: 18, accentColor: 'var(--primary)' }}
          />
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="submit" disabled={saving} className="btn btn-primary" style={{ flex: 1 }}>
            {saving ? '⏳ Đang lưu...' : editingId ? '✅ Cập nhật môn' : '➕ Tạo môn mới'}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm} className="btn btn-outline">
              Hủy
            </button>
          )}
        </div>
      </form>

      <div className="card">
        <div className="card-title">📚 Danh sách môn thi ({subjects.length})</div>
        <div className="chapter-list">
          {subjects.map((s) => (
            <div key={s.id} className="chapter-item" style={{ cursor: 'default' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    background: 'var(--primary-light)',
                    border: '1px solid var(--primary-border)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                  }}
                >
                  {s.icon}
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{s.title}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    /{s.slug} • {s.question_count} câu • {s.material_count} tài liệu
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  onClick={() => togglePublish(s)}
                  className="btn btn-outline"
                  style={{ padding: '5px 9px', fontSize: '0.78rem' }}
                  title={s.is_published ? 'Đang hiện' : 'Đang ẩn'}
                >
                  {s.is_published ? '👁️ Hiện' : '🙈 Ẩn'}
                </button>
                <button
                  onClick={() => startEdit(s)}
                  className="btn btn-outline"
                  style={{ padding: '5px 9px', fontSize: '0.78rem' }}
                >
                  ✏️ Sửa
                </button>
                <button
                  onClick={() => handleDelete(s)}
                  className="btn btn-outline"
                  style={{ padding: '5px 9px', fontSize: '0.78rem', color: 'var(--danger)' }}
                >
                  🗑️
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
