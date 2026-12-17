'use client';

import { ExternalLink, FileText } from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { MaterialItem } from '@/types/quiz';

interface Props {
  materials: MaterialItem[];
}

export function BankAndMaterialsView({ materials }: Props) {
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

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="card-title mb-0">
          <FileText className="w-4 h-4 text-[#b91c1c]" />
          <span>Kho tài liệu ôn tập ({materials.length})</span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Tài liệu tham khảo, đề cương và bản ôn tập ngoại tuyến đính kèm theo môn học.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {materials.length === 0 ? (
          <div className="card md:col-span-2 text-center text-slate-500 text-sm">
            Môn học này chưa có tài liệu đính kèm.
          </div>
        ) : (
          materials.map((m) => (
            <div key={m.id} className="card flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-[#b91c1c] flex items-center justify-center shrink-0">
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
    </div>
  );
}
