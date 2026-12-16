'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, FileText, Link2, Trash2, Upload } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { MaterialItem, SubjectCatalogItem } from '@/types/quiz';

interface Props {
  subjects: SubjectCatalogItem[];
  onRefreshCatalog: () => Promise<void>;
}

export function AdminMaterialsTab({ subjects, onRefreshCatalog }: Props) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileType, setFileType] = useState('pdf');
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState('');

  const loadMaterials = useCallback(async (sid: string) => {
    if (!sid) return;
    const supabase = createClient();
    const { data } = await supabase
      .from('materials')
      .select('*')
      .eq('subject_id', sid)
      .order('created_at', { ascending: false });
    setMaterials((data as MaterialItem[] | null) ?? []);
  }, []);

  useEffect(() => {
    if (subjectId) void loadMaterials(subjectId);
  }, [subjectId, loadMaterials]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !subjectId) return;
    setUploading(true);
    setMsg('');
    try {
      const supabase = createClient();
      const ext = file.name.split('.').pop()?.toLowerCase() || 'file';
      const storagePath = `${subjectId}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const { error } = await supabase.storage.from('study-materials').upload(storagePath, file);
      if (error) throw error;
      setFileUrl(`storage://${storagePath}`);
      setFileType(ext);
      if (!title) setTitle(file.name);
      setMsg('Đã upload file lên Supabase Storage. Bấm "Lưu tài liệu" để hoàn tất.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Lỗi upload file.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectId || !fileUrl.trim()) return;
    const supabase = createClient();
    const { error } = await supabase.from('materials').insert({
      subject_id: subjectId,
      title: title.trim(),
      description: description.trim(),
      file_url: fileUrl.trim(),
      file_type: fileType,
    });
    if (error) {
      setMsg(`Lỗi: ${error.message}`);
      return;
    }
    setTitle('');
    setDescription('');
    setFileUrl('');
    setMsg('Đã thêm tài liệu ôn tập thành công.');
    await Promise.all([loadMaterials(subjectId), onRefreshCatalog()]);
  }

  async function handleDelete(m: MaterialItem) {
    const supabase = createClient();
    if (m.file_url.startsWith('storage://')) {
      const path = m.file_url.replace('storage://', '');
      await supabase.storage.from('study-materials').remove([path]);
    }
    await supabase.from('materials').delete().eq('id', m.id);
    await Promise.all([loadMaterials(subjectId), onRefreshCatalog()]);
  }

  return (
    <div className="config-grid">
      <form onSubmit={handleSave} className="card">
        <div className="card-title">
          <Link2 className="w-4 h-4 text-red-600" />
          <span>Thêm tài liệu thi cho môn học</span>
        </div>

        <div className="form-group">
          <label className="form-label">Môn học</label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="field-input"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Tên tài liệu</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Đề cương ôn tập học kỳ 1"
            className="field-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Upload file (.pdf, .docx, .pptx...) hoặc dán link</label>
          <div className="flex gap-2">
            <input
              required
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              placeholder="https://... hoặc bấm Upload bên cạnh"
              className="field-input flex-1"
            />
            <label className="btn btn-outline cursor-pointer shrink-0">
              <Upload className="w-4 h-4" />
              <span>{uploading ? 'Đang tải...' : 'Upload'}</span>
              <input type="file" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Mô tả ngắn</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="field-input"
          />
        </div>

        {msg && <div className="notice-banner notice-banner-warn mb-4">{msg}</div>}

        <button type="submit" className="btn btn-primary w-full">
          <Check className="w-4 h-4" />
          <span>Lưu tài liệu</span>
        </button>
      </form>

      <div className="card">
        <div className="card-title">
          <FileText className="w-4 h-4 text-red-600" />
          <span>Tài liệu đã đăng ({materials.length})</span>
        </div>
        <div className="chapter-list">
          {materials.map((m) => (
            <div key={m.id} className="chapter-item" style={{ cursor: 'default' }}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900">{m.title}</div>
                  <div className="text-xs text-slate-500">
                    {m.file_type.toUpperCase()} • {m.description || m.file_url}
                  </div>
                </div>
              </div>
              <button
                onClick={() => handleDelete(m)}
                className="btn btn-outline text-red-600"
                style={{ padding: '6px 10px' }}
                title="Xóa tài liệu"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
