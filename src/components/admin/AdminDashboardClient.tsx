'use client';

import { useState } from 'react';
import { BookOpen, FileQuestion, FileText, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Profile, SubjectCatalogItem } from '@/types/quiz';
import { AdminMaterialsTab } from './AdminMaterialsTab';
import { AdminQuestionsTab } from './AdminQuestionsTab';
import { AdminSubjectsTab } from './AdminSubjectsTab';
import { AdminUsersTab } from './AdminUsersTab';

interface Props {
  initialSubjects: SubjectCatalogItem[];
  profile: Profile;
}

export function AdminDashboardClient({ initialSubjects, profile }: Props) {
  const [subjects, setSubjects] = useState<SubjectCatalogItem[]>(initialSubjects);
  const [tab, setTab] = useState<'subjects' | 'questions' | 'materials' | 'users'>('subjects');

  async function refreshCatalog() {
    const supabase = createClient();
    const [{ data }] = await Promise.all([
      supabase.rpc('get_subject_catalog'),
      fetch('/api/admin/revalidate', { method: 'POST' }).catch(() => null),
    ]);
    if (Array.isArray(data)) {
      setSubjects(data as SubjectCatalogItem[]);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Bảng điều khiển Quản trị viên</h1>
          <p className="text-sm text-slate-600">
            Quản lý môn thi, ngân hàng câu hỏi (import DOCX tô đỏ/in đậm), tài liệu ôn tập và phân quyền tài khoản.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
          Admin: {profile.email}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'subjects' as const, label: 'Môn thi', icon: BookOpen },
          { id: 'questions' as const, label: 'Câu hỏi & Import DOCX', icon: FileQuestion },
          { id: 'materials' as const, label: 'Tài liệu thi', icon: FileText },
          { id: 'users' as const, label: 'Tài khoản & Phân quyền', icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                tab === item.id
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'subjects' && <AdminSubjectsTab subjects={subjects} onRefresh={refreshCatalog} />}
      {tab === 'questions' && <AdminQuestionsTab subjects={subjects} onRefreshCatalog={refreshCatalog} />}
      {tab === 'materials' && <AdminMaterialsTab subjects={subjects} onRefreshCatalog={refreshCatalog} />}
      {tab === 'users' && <AdminUsersTab currentAdminId={profile.id} />}
    </div>
  );
}
