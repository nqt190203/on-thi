'use client';

import { useCallback, useEffect, useState } from 'react';
import { Lock, Search, Shield, Unlock, Users } from 'lucide-react';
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
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="card-title" style={{ marginBottom: 0 }}>
          <Users className="w-4 h-4 text-red-600" />
          <span>Quản lý tài khoản ({users.length})</span>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo email hoặc tên..."
            className="field-input"
            style={{ paddingLeft: 34 }}
          />
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Đang tải danh sách tài khoản...</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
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
                  <td className="px-4 py-3 font-semibold text-slate-900">{u.full_name || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.role === 'admin' ? 'badge-medium' : 'badge-gray'}`}>
                      {u.role === 'admin' ? 'Admin' : 'Học viên'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.is_active ? 'badge-easy' : 'badge-hard'}`}>
                      {u.is_active ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        onClick={() => toggleRole(u)}
                        disabled={u.id === currentAdminId}
                        className="btn btn-outline"
                        style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>{u.role === 'admin' ? 'Hạ User' : 'Cấp Admin'}</span>
                      </button>
                      <button
                        onClick={() => toggleActive(u)}
                        disabled={u.id === currentAdminId}
                        className="btn btn-outline"
                        style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                      >
                        {u.is_active ? (
                          <Lock className="w-3.5 h-3.5 text-red-600" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5 text-emerald-700" />
                        )}
                        <span>{u.is_active ? 'Khóa' : 'Mở khóa'}</span>
                      </button>
                    </div>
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
