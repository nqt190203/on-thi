'use client';

import { useState } from 'react';
import { BookOpen, FileText, HelpCircle, Layers, ShieldCheck, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Profile, SubjectCatalogItem } from '@/types/quiz';
import { AdminMaterialsTab } from './AdminMaterialsTab';
import { AdminQuestionsTab } from './AdminQuestionsTab';
import { AdminQuizzesTab } from './AdminQuizzesTab';
import { AdminSubjectsTab } from './AdminSubjectsTab';
import { AdminUsersTab } from './AdminUsersTab';

interface Props {
  initialSubjects: SubjectCatalogItem[];
  profile: Profile;
}

export function AdminDashboardClient({ initialSubjects, profile }: Props) {
  const [subjects, setSubjects] = useState<SubjectCatalogItem[]>(initialSubjects);
  const [tab, setTab] = useState<'subjects' | 'quizzes' | 'questions' | 'materials' | 'users'>('subjects');

  async function refreshCatalog() {
    const supabase = createClient();
    const [{ data }] = await Promise.all([
      supabase.rpc('get_subject_catalog'),
      fetch('/api/admin/revalidate', { method: 'POST' }).catch(() => null),
    ]);
    if (Array.isArray(data)) {
      setSubjects(
        (data as Array<Record<string, unknown>>).map((row) => ({
          id: String(row.id),
          slug: String(row.slug),
          title: String(row.title),
          description: String(row.description ?? ''),
          icon: String(row.icon ?? '📚'),
          is_published: Boolean(row.is_published),
          question_count: Number(row.question_count ?? 0),
          quiz_count: Number(row.quiz_count ?? (Number(row.question_count ?? 0) > 0 ? 1 : 0)),
          material_count: Number(row.material_count ?? 0),
          chapters: Array.isArray(row.chapters) ? (row.chapters as SubjectCatalogItem['chapters']) : [],
        }))
      );
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Bảng điều khiển Quản trị viên</h2>
            <p className="text-sm text-slate-500">
              Quản lý môn thi, ngân hàng câu hỏi (import DOCX tô đỏ/in đậm), tài liệu ôn tập và phân quyền tài khoản.
            </p>
          </div>
        </div>
        <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-rose-50 text-red-700 border border-rose-200">
          Admin: {profile.email}
        </span>
      </div>

      <div className="flex flex-wrap gap-2.5">
        {[
          { id: 'subjects' as const, label: 'Môn thi', icon: BookOpen },
          { id: 'quizzes' as const, label: 'Bài trắc nghiệm', icon: Layers },
          { id: 'questions' as const, label: 'Câu hỏi & Import DOCX', icon: HelpCircle },
          { id: 'materials' as const, label: 'Tài liệu thi', icon: FileText },
          { id: 'users' as const, label: 'Tài khoản & Phân quyền', icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`btn ${tab === item.id ? 'btn-primary' : 'btn-outline'}`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'subjects' && <AdminSubjectsTab subjects={subjects} onRefresh={refreshCatalog} />}
      {tab === 'quizzes' && <AdminQuizzesTab subjects={subjects} onRefreshCatalog={refreshCatalog} />}
      {tab === 'questions' && <AdminQuestionsTab subjects={subjects} onRefreshCatalog={refreshCatalog} />}
      {tab === 'materials' && <AdminMaterialsTab subjects={subjects} onRefreshCatalog={refreshCatalog} />}
      {tab === 'users' && <AdminUsersTab currentAdminId={profile.id} />}
    </div>
  );
}
