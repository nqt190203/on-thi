'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { History, LogIn, LogOut, ShieldCheck, BookOpen } from 'lucide-react';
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
    <header className="sticky top-0 z-50 bg-gradient-to-r from-red-800 via-red-700 to-red-600 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center text-yellow-300 font-extrabold text-xl group-hover:bg-white/20 transition">
            ★
          </div>
          <div>
            <div className="font-bold text-base sm:text-lg tracking-wide leading-tight">
              LUYỆN THI TRẮC NGHIỆM
            </div>
            <div className="text-xs text-red-100">
              Nền tảng ôn thi đa môn • Phân tầng Dễ → Khó
            </div>
          </div>
        </Link>

        <nav className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
              pathname === '/'
                ? 'bg-white text-red-800'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Môn thi
          </Link>

          {profile && (
            <Link
              href="/history"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
                pathname.startsWith('/history')
                  ? 'bg-white text-red-800'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              <History className="w-4 h-4" />
              Lịch sử
            </Link>
          )}

          {profile?.role === 'admin' && profile.is_active && (
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
                pathname.startsWith('/admin')
                  ? 'bg-amber-300 text-slate-900'
                  : 'bg-amber-400/90 text-slate-900 hover:bg-amber-300'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Quản trị
            </Link>
          )}

          {profile ? (
            <div className="flex items-center gap-2 pl-2 border-l border-white/25">
              <div className="hidden sm:block text-right leading-tight">
                <div className="text-xs font-bold">{profile.full_name || profile.email}</div>
                <div className="text-[11px] text-red-100">
                  {profile.role === 'admin' ? 'Quản trị viên' : 'Học viên'}
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold bg-white/15 hover:bg-white/25 transition cursor-pointer"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">Đăng xuất</span>
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold bg-white text-red-800 hover:bg-red-50 transition shadow-sm"
            >
              <LogIn className="w-4 h-4" />
              Đăng nhập / Đăng ký
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
