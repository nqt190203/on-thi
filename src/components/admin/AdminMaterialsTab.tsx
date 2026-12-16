'use client';

import { useCallback, useEffect, useState } from 'react';
import { FileUp, Link2, Trash2 } from 'lucide-react';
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
      setMsg('✅ Đã upload file lên Supabase Storage! Bấm "Lưu tài liệu" để hoàn tất.');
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
    setMsg('✅ Đã thêm tài liệu ôn tập!');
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
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-6">
      <form onSubmit={handleSave} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <h3 className="font-bold text-slate-900">📄 Thêm tài liệu thi cho môn học</h3>

        <div>
          <label className="block text-xs font-semibold mb-1">Môn học</label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.icon} {s.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Tên tài liệu</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Đề cương ôn tập học kỳ 1"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Upload file (.pdf, .docx, .pptx...) hoặc dán link</label>
          <div className="flex gap-2">
            <input
              required
              value={fileUrl}
              onChange={(e) => setFileUrl(e.target.value)}
              placeholder="https://... hoặc upload file bên cạnh"
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold cursor-pointer">
              <FileUp className="w-4 h-4" />
              {uploading ? 'Đang tải...' : 'Upload'}
              <input type="file" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Mô tả ngắn</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>

        {msg && <div className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5">{msg}</div>}

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Link2 className="w-4 h-4" />
          Lưu tài liệu
        </button>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h3 className="font-bold text-slate-900">Tài liệu đã đăng ({materials.length})</h3>
        <div className="space-y-2.5">
          {materials.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-slate-200 p-3.5 flex items-center justify-between gap-3"
            >
              <div>
                <div className="font-bold text-sm text-slate-900">{m.title}</div>
                <div className="text-xs text-slate-500">
                  {m.file_type.toUpperCase()} • {m.description || m.file_url}
                </div>
              </div>
              <button
                onClick={() => handleDelete(m)}
                className="p-2 rounded-lg border border-slate-200 hover:bg-red-50 cursor-pointer"
                title="Xóa tài liệu"
              >
                <Trash2 className="w-4 h-4 text-red-600" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
