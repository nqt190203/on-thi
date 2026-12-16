'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

function AuthFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/';

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!isSupabaseConfigured()) {
      setError('Chưa cấu hình biến môi trường Supabase (.env.local).');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      if (tab === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
        router.push(nextUrl);
        router.refresh();
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() || email.split('@')[0] },
          },
        });
        if (signUpErr) throw signUpErr;

        if (data.session) {
          router.push(nextUrl);
          router.refresh();
        } else {
          setMessage(
            '✅ Đăng ký thành công! Vui lòng kiểm tra email để xác nhận tài khoản rồi đăng nhập.'
          );
          setTab('login');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card" style={{ maxWidth: 460, margin: '24px auto', padding: 28 }}>
      <div style={{ textAlign: 'center', marginBottom: 20 }}>
        <div
          style={{
            width: 48,
            height: 48,
            margin: '0 auto 12px',
            borderRadius: 12,
            background: 'var(--primary-light)',
            border: '1px solid var(--primary-border)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 22,
            fontWeight: 800,
          }}
        >
          ★
        </div>
        <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text)' }}>
          {tab === 'login' ? 'Đăng nhập tài khoản' : 'Tạo tài khoản học viên'}
        </h2>
        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: 4 }}>
          Mở khóa toàn bộ ngân hàng câu hỏi, xem đáp án chi tiết, tài liệu ôn tập và lưu điểm thi.
        </p>
      </div>

      <div className="mode-cards" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 20 }}>
        <button
          type="button"
          onClick={() => {
            setTab('login');
            setError('');
          }}
          className={`mode-option ${tab === 'login' ? 'active' : ''}`}
          style={{ textAlign: 'center', padding: '10px 12px' }}
        >
          <h4 style={{ marginBottom: 0 }}>🔐 Đăng nhập</h4>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('register');
            setError('');
          }}
          className={`mode-option ${tab === 'register' ? 'active' : ''}`}
          style={{ textAlign: 'center', padding: '10px 12px' }}
        >
          <h4 style={{ marginBottom: 0 }}>📝 Đăng ký mới</h4>
        </button>
      </div>

      {error && (
        <div className="notice-banner notice-banner-primary" style={{ marginBottom: 16 }}>
          ❌ {error}
        </div>
      )}

      {message && (
        <div
          className="notice-banner"
          style={{
            marginBottom: 16,
            background: 'var(--success-bg)',
            border: '1px solid var(--success-border)',
            color: '#14532d',
          }}
        >
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {tab === 'register' && (
          <div className="form-group">
            <label className="form-label" htmlFor="inpFullName">
              Họ và tên
            </label>
            <input
              id="inpFullName"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="field-input"
            />
          </div>
        )}

        <div className="form-group">
          <label className="form-label" htmlFor="inpEmail">
            Email
          </label>
          <input
            id="inpEmail"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ban@example.com"
            className="field-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="inpPassword">
            Mật khẩu
          </label>
          <input
            id="inpPassword"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Tối thiểu 6 ký tự"
            className="field-input"
          />
        </div>

        <button type="submit" disabled={loading} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
          {loading
            ? '⏳ Đang xử lý...'
            : tab === 'login'
              ? '🔐 Đăng nhập ngay'
              : '✅ Tạo tài khoản miễn phí'}
        </button>
      </form>

      <div
        style={{
          marginTop: 18,
          paddingTop: 14,
          borderTop: '1px solid var(--border)',
          textAlign: 'center',
          fontSize: '0.84rem',
          color: 'var(--text-muted)',
        }}
      >
        Hoặc quay lại{' '}
        <Link href="/" style={{ color: 'var(--primary)', fontWeight: 700 }}>
          🏠 Trang chủ làm thử 5–10 câu
        </Link>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="card" style={{ textAlign: 'center' }}>Đang tải...</div>}>
      <AuthFormInner />
    </Suspense>
  );
}
