'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Profile, UserRole } from '@/types/quiz';

interface Props {
  currentAdminId: string;
}

export function AdminUsersTab({ currentAdminId }: Props) {
  const [users, setUsers] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    setUsers((data as Profile[] | null) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function toggleRole(u: Profile) {
    if (u.id === currentAdminId) {
      alert('Không thể tự hạ quyền tài khoản Admin đang đăng nhập.');
      return;
    }
    const nextRole: UserRole = u.role === 'admin' ? 'user' : 'admin';
    const supabase = createClient();
    await supabase.from('profiles').update({ role: nextRole }).eq('id', u.id);
    await loadUsers();
  }

  async function toggleActive(u: Profile) {
    if (u.id === currentAdminId) {
      alert('Không thể tự khóa tài khoản đang đăng nhập.');
      return;
    }
    const supabase = createClient();
    await supabase.from('profiles').update({ is_active: !u.is_active }).eq('id', u.id);
    await loadUsers();
  }

  const filtered = users.filter((u) => {
    const kw = search.trim().toLowerCase();
    if (!kw) return true;
    return u.email.toLowerCase().includes(kw) || u.full_name.toLowerCase().includes(kw);
  });

  return (
    <div className="card">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div className="card-title" style={{ marginBottom: 0 }}>
          👥 Quản lý tài khoản ({users.length})
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍 Tìm theo email hoặc tên..."
          className="field-input"
          style={{ maxWidth: 300 }}
        />
      </div>

      {loading ? (
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Đang tải danh sách tài khoản...</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="w-full text-sm text-left">
            <thead style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
              <tr>
                <th className="px-4 py-3 font-semibold">Họ tên</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Vai trò</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-semibold">{u.full_name || '—'}</td>
                  <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.role === 'admin' ? 'badge-medium' : 'badge-gray'}`}>
                      {u.role === 'admin' ? '⚙️ Admin' : '👤 Học viên'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.is_active ? 'badge-easy' : 'badge-hard'}`}>
                      {u.is_active ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right" style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                    <button
                      onClick={() => toggleRole(u)}
                      disabled={u.id === currentAdminId}
                      className="btn btn-outline"
                      style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                    >
                      {u.role === 'admin' ? '⬇️ Hạ User' : '⬆️ Cấp Admin'}
                    </button>
                    <button
                      onClick={() => toggleActive(u)}
                      disabled={u.id === currentAdminId}
                      className="btn btn-outline"
                      style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                    >
                      {u.is_active ? '🔒 Khóa' : '🔓 Mở'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
