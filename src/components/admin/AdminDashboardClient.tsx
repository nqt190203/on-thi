'use client';

import { useState } from 'react';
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
    <div>
      <div className="hero-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text)' }}>
              ⚙️ Bảng điều khiển Quản trị viên
            </h2>
            <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>
              Quản lý môn thi, ngân hàng câu hỏi (import DOCX tô đỏ/in đậm), tài liệu ôn tập và phân quyền tài khoản.
            </p>
          </div>
          <span
            className="badge"
            style={{
              background: 'var(--primary-light)',
              color: 'var(--primary-dark)',
              border: '1px solid var(--primary-border)',
              padding: '6px 12px',
            }}
          >
            👤 Admin: {profile.email}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
        {[
          { id: 'subjects' as const, label: '📚 Môn thi' },
          { id: 'questions' as const, label: '❓ Câu hỏi & Import DOCX' },
          { id: 'materials' as const, label: '📄 Tài liệu thi' },
          { id: 'users' as const, label: '👥 Tài khoản & Phân quyền' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`btn ${tab === item.id ? 'btn-primary' : 'btn-outline'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'subjects' && <AdminSubjectsTab subjects={subjects} onRefresh={refreshCatalog} />}
      {tab === 'questions' && <AdminQuestionsTab subjects={subjects} onRefreshCatalog={refreshCatalog} />}
      {tab === 'materials' && <AdminMaterialsTab subjects={subjects} onRefreshCatalog={refreshCatalog} />}
      {tab === 'users' && <AdminUsersTab currentAdminId={profile.id} />}
    </div>
  );
}
