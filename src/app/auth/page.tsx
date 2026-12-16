'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  GraduationCap,
  LogIn,
  UserPlus,
} from 'lucide-react';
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
            'Đăng ký thành công! Vui lòng kiểm tra email để xác nhận tài khoản rồi đăng nhập.'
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
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-7 max-w-md mx-auto mt-6">
      <div className="text-center mb-5">
        <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-rose-100 text-red-700 flex items-center justify-center">
          <GraduationCap className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900">
          {tab === 'login' ? 'Đăng nhập tài khoản' : 'Tạo tài khoản học viên'}
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Mở khóa toàn bộ ngân hàng câu hỏi, xem đáp án chi tiết, tài liệu ôn tập và lưu điểm thi.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 mb-5">
        <button
          type="button"
          onClick={() => {
            setTab('login');
            setError('');
          }}
          className={`mode-option flex items-center justify-center gap-2 py-2.5 ${
            tab === 'login' ? 'active' : ''
          }`}
        >
          <LogIn className="w-4 h-4" />
          <h4 style={{ marginBottom: 0 }}>Đăng nhập</h4>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('register');
            setError('');
          }}
          className={`mode-option flex items-center justify-center gap-2 py-2.5 ${
            tab === 'register' ? 'active' : ''
          }`}
        >
          <UserPlus className="w-4 h-4" />
          <h4 style={{ marginBottom: 0 }}>Đăng ký mới</h4>
        </button>
      </div>

      {error && (
        <div className="notice-banner notice-banner-primary mb-4">
          <span className="inline-flex items-center gap-2 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </span>
        </div>
      )}

      {message && (
        <div
          className="notice-banner mb-4"
          style={{
            background: 'var(--success-bg)',
            border: '1px solid var(--success-border)',
            color: '#14532d',
          }}
        >
          <span className="inline-flex items-center gap-2 text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </span>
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

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition shadow-sm cursor-pointer"
        >
          {tab === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
          <span>
            {loading
              ? 'Đang xử lý...'
              : tab === 'login'
                ? 'Đăng nhập ngay'
                : 'Tạo tài khoản miễn phí'}
          </span>
        </button>
      </form>

      <div className="mt-5 pt-4 border-t border-slate-200 text-center text-xs text-slate-500">
        <Link href="/" className="inline-flex items-center gap-1.5 text-red-700 font-bold hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Quay lại Trang chủ làm thử 5–10 câu</span>
        </Link>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="card text-center text-slate-500">Đang tải...</div>}>
      <AuthFormInner />
    </Suspense>
  );
}
