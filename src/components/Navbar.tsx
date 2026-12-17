'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  GraduationCap,
  History,
  LogIn,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { Profile } from '@/types/quiz';

export function Navbar({ profile }: { profile: Profile | null }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand">
          <div className="brand-icon">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h1>ÔN THI TRẮC NGHIỆM ĐA MÔN</h1>
            <p>Ngân hàng câu hỏi chuẩn hóa • Đề thi phân tầng Dễ → Khó</p>
          </div>
        </Link>

        <div className="topbar-actions">
          <Link
            href="/"
            className={`btn ${pathname === '/' ? 'btn-white' : 'btn-ghost-white'}`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Trang chủ</span>
          </Link>

          {profile && (
            <Link
              href="/history"
              className={`btn ${pathname.startsWith('/history') ? 'btn-white' : 'btn-ghost-white'}`}
            >
              <History className="w-4 h-4" />
              <span>Tài khoản &amp; Lịch sử</span>
            </Link>
          )}

          {profile?.role === 'admin' && profile.is_active && (
            <Link
              href="/admin"
              className={`btn ${pathname.startsWith('/admin') ? 'btn-white' : 'btn-ghost-white'}`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Quản trị</span>
            </Link>
          )}

          {profile ? (
            <>
              <Link
                href="/history?tab=account"
                title="Xem và chỉnh sửa thông tin tài khoản"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl transition"
              >
                <User className="w-3.5 h-3.5" />
                <span>{profile.full_name || profile.email}</span>
                {profile.role === 'admin' && (
                  <span className="px-2 py-0.5 rounded-full bg-white/20 text-[11px]">Admin</span>
                )}
              </Link>
              <button onClick={handleLogout} className="btn btn-ghost-white" type="button">
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </>
          ) : (
            <Link href="/auth" className="btn btn-white">
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập / Đăng ký</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
