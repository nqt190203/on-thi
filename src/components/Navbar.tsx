'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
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
          <div className="brand-icon">★</div>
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
            🏠 Trang chủ
          </Link>

          {profile && (
            <Link
              href="/history"
              className={`btn ${pathname.startsWith('/history') ? 'btn-white' : 'btn-ghost-white'}`}
            >
              📊 Lịch sử thi
            </Link>
          )}

          {profile?.role === 'admin' && profile.is_active && (
            <Link
              href="/admin"
              className={`btn ${pathname.startsWith('/admin') ? 'btn-white' : 'btn-ghost-white'}`}
            >
              ⚙️ Quản trị
            </Link>
          )}

          {profile ? (
            <>
              <span
                style={{
                  fontSize: '0.82rem',
                  opacity: 0.92,
                  padding: '0 6px',
                  fontWeight: 600,
                }}
              >
                👤 {profile.full_name || profile.email}
                {profile.role === 'admin' ? ' (Admin)' : ''}
              </span>
              <button onClick={handleLogout} className="btn btn-ghost-white" type="button">
                🚪 Đăng xuất
              </button>
            </>
          ) : (
            <Link href="/auth" className="btn btn-white">
              🔐 Đăng nhập / Đăng ký
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
