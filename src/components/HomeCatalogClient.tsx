'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BookMarked,
  BookOpen,
  FileText,
  GraduationCap,
  Lock,
  LogIn,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { Profile, SubjectCatalogItem } from '@/types/quiz';

interface Props {
  subjects: SubjectCatalogItem[];
  profile: Profile | null;
  usingFallback: boolean;
}

const PASTEL_STYLES = [
  'bg-rose-50 text-rose-700 border border-rose-100',
  'bg-amber-50 text-amber-700 border border-amber-100',
  'bg-blue-50 text-blue-700 border border-blue-100',
  'bg-emerald-50 text-emerald-700 border border-emerald-100',
];

export function HomeCatalogClient({ subjects, profile, usingFallback }: Props) {
  const [keyword, setKeyword] = useState('');

  const filteredSubjects = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    if (!kw) return subjects;
    return subjects.filter(
      (s) =>
        s.title.toLowerCase().includes(kw) ||
        s.description.toLowerCase().includes(kw) ||
        s.slug.toLowerCase().includes(kw)
    );
  }, [subjects, keyword]);

  const totalQuestions = subjects.reduce((acc, s) => acc + s.question_count, 0);
  const totalEasy = subjects.reduce((acc, s) => acc + s.easy_count, 0);
  const totalMedium = subjects.reduce((acc, s) => acc + s.medium_count, 0);
  const totalHard = subjects.reduce((acc, s) => acc + s.hard_count, 0);

  return (
    <div className="space-y-6">
      {usingFallback && (
        <div className="notice-banner notice-banner-warn">
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>Chế độ Dữ liệu Mẫu (Chưa kết nối Supabase):</strong> Đang dùng bộ câu hỏi mẫu. Hãy kiểm tra{' '}
              <code>.env.local</code> và chạy <code>supabase/schema.sql</code>.
            </span>
          </span>
        </div>
      )}

      {/* Hero Card */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200/80 text-rose-800 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              NỀN TẢNG LUYỆN THI TRẮC NGHIỆM ĐA MÔN
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Hệ thống Luyện đề &amp; Thi thử Trắc nghiệm Đa môn
            </h2>
            <p className="text-sm text-slate-500">
              Ngân hàng câu hỏi chuẩn hóa theo từng môn học, từng chương và 3 cấp độ nhận thức (Dễ – Trung bình – Khó).
            </p>
          </div>

          {subjects[0] && (
            <Link
              href={`/subjects/${subjects[0].slug}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white font-semibold text-sm shadow-sm transition shrink-0"
            >
              <Zap className="w-4 h-4" />
              <span>{profile ? `Vào thi nhanh: ${subjects[0].title}` : 'Làm thử ngay (5–10 câu)'}</span>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3">
            <div className="text-xl font-extrabold text-slate-900">{subjects.length}</div>
            <div className="text-xs text-slate-500 mt-0.5">Tổng số môn thi</div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3">
            <div className="text-xl font-extrabold text-[#b91c1c]">{totalQuestions}</div>
            <div className="text-xs text-slate-500 mt-0.5">Tổng số câu hỏi</div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3">
            <div className="text-xl font-extrabold text-emerald-700">{totalEasy}</div>
            <div className="text-xs text-slate-500 mt-0.5">Mức độ Dễ</div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3">
            <div className="text-xl font-extrabold text-amber-700">{totalMedium}</div>
            <div className="text-xs text-slate-500 mt-0.5">Mức độ Trung bình</div>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-4 py-3">
            <div className="text-xl font-extrabold text-rose-700">{totalHard}</div>
            <div className="text-xs text-slate-500 mt-0.5">Mức độ Khó</div>
          </div>
        </div>

        {!profile && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-slate-700">
              <Lock className="w-4 h-4 text-rose-700 shrink-0" />
              <span>
                <strong>Chế độ Khách:</strong> Bạn có thể làm thử <strong>5–10 câu</strong> mỗi môn để xem điểm tổng.{' '}
                <strong className="text-slate-900">Đăng nhập miễn phí</strong> để xem chi tiết đáp án, thi 50 câu/60 phút, tra cứu ngân hàng đề &amp; tải tài liệu.
              </span>
            </div>
            <Link
              href="/auth"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-300 bg-white hover:bg-rose-50 text-[#991b1b] font-semibold text-xs sm:text-sm transition shrink-0"
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập / Đăng ký ngay</span>
            </Link>
          </div>
        )}
      </div>

      {/* Subject List Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 font-extrabold text-slate-900 text-base">
          <BookOpen className="w-5 h-5 text-[#b91c1c]" />
          <span>Danh sách môn thi hiện có ({filteredSubjects.length})</span>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Nhập tên môn thi để tìm nhanh..."
            className="field-input"
            style={{ paddingLeft: 34 }}
          />
        </div>
      </div>

      {/* Subject Cards */}
      {filteredSubjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500 text-sm">
          {keyword.trim()
            ? `Không tìm thấy môn thi nào khớp với từ khóa "${keyword}".`
            : 'Hiện chưa có môn thi nào được mở công khai.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSubjects.map((subject, idx) => {
            const pastelCls = PASTEL_STYLES[idx % PASTEL_STYLES.length];
            return (
              <div
                key={subject.id}
                className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${pastelCls}`}>
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {!subject.is_published && <span className="badge badge-gray">Đang ẩn</span>}
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {subject.question_count} câu
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                      {subject.title}
                    </h3>
                    <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                      {subject.description || 'Bộ đề trắc nghiệm chuẩn hóa theo chương mục và độ khó.'}
                    </p>
                  </div>

                  <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-1.5 text-xs text-slate-600 flex items-center gap-3 flex-wrap">
                    <span>Dễ: <strong className="text-emerald-700">{subject.easy_count}</strong></span>
                    <span className="text-slate-300">•</span>
                    <span>TB: <strong className="text-amber-700">{subject.medium_count}</strong></span>
                    <span className="text-slate-300">•</span>
                    <span>Khó: <strong className="text-rose-700">{subject.hard_count}</strong></span>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <BookMarked className="w-3.5 h-3.5" />
                      {subject.chapters.length} phần
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" />
                      {subject.material_count} tài liệu
                    </span>
                  </div>

                  <Link
                    href={`/subjects/${subject.slug}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-[#b91c1c] hover:text-white hover:border-[#b91c1c] text-[#991b1b] text-xs sm:text-sm font-semibold transition"
                  >
                    <span>{profile ? 'Vào ôn thi' : 'Làm thử'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {profile?.role === 'admin' && (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-slate-700">
            <ShieldCheck className="w-5 h-5 text-[#b91c1c] shrink-0" />
            <span>
              <strong>Quyền Quản trị viên:</strong> Bạn có thể thêm môn thi mới, import câu hỏi <code>.docx</code>, đăng tài liệu và quản lý tài khoản.
            </span>
          </div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-[#b91c1c] hover:text-white text-[#991b1b] text-sm font-semibold transition"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Mở trang Quản trị</span>
          </Link>
        </div>
      )}
    </div>
  );
}
