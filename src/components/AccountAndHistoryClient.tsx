'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  GraduationCap,
  History,
  KeyRound,
  Save,
  ShieldCheck,
  TrendingUp,
  User,
} from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { ExamAttemptItem, Profile } from '@/types/quiz';

interface Props {
  profile: Profile;
  attempts: ExamAttemptItem[];
  initialTab?: 'history' | 'account';
}

interface SubjectSummary {
  subjectId: string;
  title: string;
  slug: string;
  attemptCount: number;
  avgScore: number;
  bestScore: number;
  latestAt: string;
  quizTitles: string[];
}

export function AccountAndHistoryClient({
  profile,
  attempts,
  initialTab = 'history',
}: Props) {
  const router = useRouter();
  const [tab, setTab] = useState<'history' | 'account'>(initialTab);
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');

  // Name update state
  const [fullName, setFullName] = useState(profile.full_name || '');
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Password update state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const subjectSummaries = useMemo<SubjectSummary[]>(() => {
    const map = new Map<string, SubjectSummary & { totalScore: number; quizSet: Set<string> }>();

    for (const a of attempts) {
      const key = a.subject_id || a.subjects?.slug || 'unknown';
      const score = Number(a.score_10) || 0;
      const existing = map.get(key);
      const quizTitle = a.quizzes?.title?.trim();

      if (!existing) {
        const quizSet = new Set<string>();
        if (quizTitle) quizSet.add(quizTitle);
        map.set(key, {
          subjectId: key,
          title: a.subjects?.title ?? 'Môn học',
          slug: a.subjects?.slug ?? '',
          attemptCount: 1,
          avgScore: score,
          bestScore: score,
          latestAt: a.created_at,
          totalScore: score,
          quizSet,
          quizTitles: quizTitle ? [quizTitle] : [],
        });
      } else {
        existing.attemptCount += 1;
        existing.totalScore += score;
        existing.avgScore = existing.totalScore / existing.attemptCount;
        if (score > existing.bestScore) existing.bestScore = score;
        if (new Date(a.created_at) > new Date(existing.latestAt)) {
          existing.latestAt = a.created_at;
        }
        if (quizTitle) {
          existing.quizSet.add(quizTitle);
          existing.quizTitles = [...existing.quizSet];
        }
      }
    }

    return [...map.values()].sort(
      (a, b) => new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime()
    );
  }, [attempts]);

  const filteredAttempts = useMemo(() => {
    if (subjectFilter === 'ALL') return attempts;
    return attempts.filter((a) => a.subject_id === subjectFilter);
  }, [attempts, subjectFilter]);

  const overallStats = useMemo(() => {
    if (attempts.length === 0) {
      return { totalAttempts: 0, subjectCount: 0, avgScore: '0.00', bestScore: '0.00' };
    }
    const scores = attempts.map((a) => Number(a.score_10) || 0);
    const sum = scores.reduce((acc, s) => acc + s, 0);
    const best = Math.max(...scores);
    return {
      totalAttempts: attempts.length,
      subjectCount: subjectSummaries.length,
      avgScore: (sum / attempts.length).toFixed(2),
      bestScore: best.toFixed(2),
    };
  }, [attempts, subjectSummaries.length]);

  async function handleUpdateName(e: React.FormEvent) {
    e.preventDefault();
    setNameFeedback(null);
    const trimmed = fullName.trim();
    if (trimmed.length < 2) {
      setNameFeedback({ type: 'err', text: 'Tên hiển thị cần có ít nhất 2 ký tự.' });
      return;
    }
    if (!isSupabaseConfigured()) {
      setNameFeedback({ type: 'err', text: 'Chưa cấu hình kết nối Supabase.' });
      return;
    }

    setSavingName(true);
    try {
      const supabase = createClient();
      const { error: authErr } = await supabase.auth.updateUser({
        data: { full_name: trimmed },
      });
      if (authErr) throw authErr;

      // Sync to public.profiles via SECURITY DEFINER RPC (safe if SQL isn't run yet)
      await supabase.rpc('update_my_profile_name', { p_full_name: trimmed });

      setNameFeedback({ type: 'ok', text: 'Đã cập nhật tên hiển thị thành công!' });
      router.refresh();
    } catch (err) {
      setNameFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể cập nhật tên.',
      });
    } finally {
      setSavingName(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdFeedback(null);

    if (!currentPassword) {
      setPwdFeedback({ type: 'err', text: 'Vui lòng nhập mật khẩu hiện tại.' });
      return;
    }
    if (newPassword.length < 6) {
      setPwdFeedback({ type: 'err', text: 'Mật khẩu mới cần tối thiểu 6 ký tự.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdFeedback({ type: 'err', text: 'Mật khẩu xác nhận không khớp.' });
      return;
    }
    if (!isSupabaseConfigured()) {
      setPwdFeedback({ type: 'err', text: 'Chưa cấu hình kết nối Supabase.' });
      return;
    }

    setSavingPwd(true);
    try {
      const supabase = createClient();
      const { error: verifyErr } = await supabase.auth.signInWithPassword({
        email: profile.email,
        password: currentPassword,
      });
      if (verifyErr) {
        throw new Error('Mật khẩu hiện tại không chính xác.');
      }

      const { error: upErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (upErr) throw upErr;

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdFeedback({ type: 'ok', text: 'Đổi mật khẩu thành công!' });
    } catch (err) {
      setPwdFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể đổi mật khẩu.',
      });
    } finally {
      setSavingPwd(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 text-[#b91c1c] flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              {profile.full_name || profile.email}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {profile.email} •{' '}
              {profile.role === 'admin' ? 'Quản trị viên' : 'Học viên'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('history')}
            className={`btn ${tab === 'history' ? 'btn-primary' : 'btn-outline'}`}
          >
            <History className="w-4 h-4" />
            <span>Thống kê &amp; Lịch sử thi</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('account')}
            className={`btn ${tab === 'account' ? 'btn-primary' : 'btn-outline'}`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Thông tin &amp; Đổi mật khẩu</span>
          </button>
          <Link href="/" className="btn btn-outline">
            <ArrowLeft className="w-4 h-4" />
            <span>Trang chủ</span>
          </Link>
        </div>
      </div>

      {/* 4 Overall Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-5 py-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 text-[#b91c1c] flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900">{overallStats.totalAttempts}</div>
            <div className="text-xs text-slate-500">Tổng số lần thi</div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-5 py-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-700 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900">{overallStats.subjectCount}</div>
            <div className="text-xs text-slate-500">Môn học đã thi</div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-5 py-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900">{overallStats.avgScore}</div>
            <div className="text-xs text-slate-500">Điểm trung bình</div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-5 py-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-2xl font-extrabold text-slate-900">{overallStats.bestScore}</div>
            <div className="text-xs text-slate-500">Điểm cao nhất</div>
          </div>
        </div>
      </div>

      {tab === 'history' ? (
        <div className="space-y-6">
          {/* Subject Breakdown Summary */}
          {subjectSummaries.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-2 font-extrabold text-slate-900 text-base">
                <BarChart3 className="w-5 h-5 text-[#b91c1c]" />
                <span>Tổng hợp theo từng môn học ({subjectSummaries.length})</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subjectSummaries.map((sub) => (
                  <div
                    key={sub.subjectId}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                          {sub.title}
                        </h3>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white border border-slate-200 text-slate-700 shrink-0">
                          {sub.attemptCount} lần thi
                        </span>
                      </div>

                      {sub.quizTitles.length > 0 && (
                        <p className="text-xs text-slate-500 line-clamp-2">
                          <strong>Bài đã làm:</strong> {sub.quizTitles.join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-3 text-slate-600">
                        <span>
                          Điểm TB: <strong className="text-slate-900">{sub.avgScore.toFixed(2)}</strong>
                        </span>
                        <span className="text-slate-300">•</span>
                        <span>
                          Cao nhất: <strong className="text-[#b91c1c]">{sub.bestScore.toFixed(2)}</strong>
                        </span>
                      </div>

                      {sub.slug && (
                        <Link
                          href={`/subjects/${sub.slug}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#991b1b] hover:underline"
                        >
                          <span>Thi tiếp</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Detailed Attempt Table */}
          {attempts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
              <Award className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm text-slate-500">Bạn chưa hoàn thành bài thi nào.</p>
              <Link href="/" className="btn btn-primary">
                Chọn môn bắt đầu thi ngay
              </Link>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="font-extrabold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                  <History className="w-4 h-4 text-[#b91c1c]" />
                  <span>Chi tiết các lần thi ({filteredAttempts.length})</span>
                </div>

                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="field-input"
                  style={{ width: 'auto', minWidth: 220 }}
                >
                  <option value="ALL">Tất cả môn học ({attempts.length})</option>
                  {subjectSummaries.map((s) => (
                    <option key={s.subjectId} value={s.subjectId}>
                      {s.title} ({s.attemptCount})
                    </option>
                  ))}
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Môn học / Bài thi</th>
                      <th className="px-4 py-3 font-semibold">Chế độ</th>
                      <th className="px-4 py-3 font-semibold">Số câu đúng</th>
                      <th className="px-4 py-3 font-semibold">Điểm (Thang 10)</th>
                      <th className="px-4 py-3 font-semibold">Thời gian</th>
                      <th className="px-4 py-3 font-semibold">Ngày thi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAttempts.map((a) => {
                      const mins = Math.floor(a.duration_seconds / 60);
                      const secs = a.duration_seconds % 60;
                      return (
                        <tr key={a.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            {a.subjects ? (
                              <Link
                                href={`/subjects/${a.subjects.slug}${a.quizzes?.slug ? `?quiz=${a.quizzes.slug}` : ''}`}
                                className="font-semibold text-slate-900 inline-flex items-center gap-2 hover:text-[#b91c1c]"
                              >
                                <GraduationCap className="w-4 h-4 text-[#b91c1c] shrink-0" />
                                <span>{a.subjects.title}</span>
                              </Link>
                            ) : (
                              <span className="font-semibold text-slate-900">Môn học</span>
                            )}
                            {a.quizzes?.title && (
                              <div className="text-xs text-slate-500 mt-0.5 pl-6">
                                {a.quizzes.title}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {a.mode === 'exam'
                              ? 'Thi thử Tiêu chuẩn'
                              : a.mode === 'practice'
                                ? 'Ôn tập nhanh'
                                : 'Tùy chỉnh'}
                          </td>
                          <td className="px-4 py-3 font-semibold">
                            {a.correct_count}/{a.total_questions}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-[#991b1b] border border-rose-200">
                              {Number(a.score_10).toFixed(2)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {mins}p {secs}s
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-500 text-xs">
                            {new Date(a.created_at).toLocaleString('vi-VN')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="config-grid">
          {/* Card 1: Profile & Update Display Name */}
          <form onSubmit={handleUpdateName} className="card space-y-4">
            <div className="card-title mb-0">
              <User className="w-4 h-4 text-[#b91c1c]" />
              <span>Thông tin tài khoản &amp; Đổi tên</span>
            </div>

            {nameFeedback && (
              <div
                className={`notice-banner ${
                  nameFeedback.type === 'ok' ? 'notice-banner-warn' : 'notice-banner-primary'
                }`}
                style={
                  nameFeedback.type === 'ok'
                    ? {
                        background: 'var(--success-bg)',
                        borderColor: 'var(--success-border)',
                        color: '#14532d',
                      }
                    : undefined
                }
              >
                <span className="inline-flex items-center gap-2 text-sm">
                  {nameFeedback.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{nameFeedback.text}</span>
                </span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email đăng nhập</label>
              <input
                type="email"
                value={profile.email}
                disabled
                className="field-input bg-slate-100 text-slate-500 cursor-not-allowed"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="inpFullName">
                Họ và tên hiển thị
              </label>
              <input
                id="inpFullName"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nhập họ tên của bạn"
                className="field-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
              <div>
                <span className="text-slate-400 block">Vai trò</span>
                <span className="font-semibold text-slate-800 inline-flex items-center gap-1 mt-0.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#b91c1c]" />
                  {profile.role === 'admin' ? 'Quản trị viên' : 'Học viên'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Ngày tham gia</span>
                <span className="font-semibold text-slate-800 mt-0.5 block">
                  {new Date(profile.created_at).toLocaleDateString('vi-VN')}
                </span>
              </div>
            </div>

            <button type="submit" disabled={savingName} className="btn btn-primary w-full">
              <Save className="w-4 h-4" />
              <span>{savingName ? 'Đang lưu...' : 'Lưu tên hiển thị'}</span>
            </button>
          </form>

          {/* Card 2: Change Password */}
          <form onSubmit={handleChangePassword} className="card space-y-4">
            <div className="card-title mb-0">
              <KeyRound className="w-4 h-4 text-[#b91c1c]" />
              <span>Thay đổi mật khẩu</span>
            </div>

            {pwdFeedback && (
              <div
                className={`notice-banner ${
                  pwdFeedback.type === 'ok' ? 'notice-banner-warn' : 'notice-banner-primary'
                }`}
                style={
                  pwdFeedback.type === 'ok'
                    ? {
                        background: 'var(--success-bg)',
                        borderColor: 'var(--success-border)',
                        color: '#14532d',
                      }
                    : undefined
                }
              >
                <span className="inline-flex items-center gap-2 text-sm">
                  {pwdFeedback.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{pwdFeedback.text}</span>
                </span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="inpCurrPwd">
                Mật khẩu hiện tại
              </label>
              <input
                id="inpCurrPwd"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Nhập mật khẩu đang dùng"
                className="field-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="inpNewPwd">
                Mật khẩu mới (tối thiểu 6 ký tự)
              </label>
              <input
                id="inpNewPwd"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nhập mật khẩu mới"
                className="field-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="inpConfirmPwd">
                Xác nhận mật khẩu mới
              </label>
              <input
                id="inpConfirmPwd"
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu mới"
                className="field-input"
              />
            </div>

            <button type="submit" disabled={savingPwd} className="btn btn-primary w-full">
              <KeyRound className="w-4 h-4" />
              <span>{savingPwd ? 'Đang cập nhật...' : 'Đổi mật khẩu'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
