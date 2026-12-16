'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookMarked, FileText, Lock, Search, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import type { Profile, SubjectCatalogItem } from '@/types/quiz';

interface Props {
  subjects: SubjectCatalogItem[];
  profile: Profile | null;
  usingFallback: boolean;
}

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
  const totalMaterials = subjects.reduce((acc, s) => acc + s.material_count, 0);

  return (
    <div className="space-y-6">
      {usingFallback && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong>Chế độ Dữ liệu Mẫu (Chưa kết nối Supabase):</strong> Bạn vẫn có thể trải nghiệm làm thử môn{' '}
            <strong>Lịch sử Đảng (325 câu)</strong>. Để bật Đăng nhập/Đăng ký & Quản trị Admin thật, hãy điền{' '}
            <code className="bg-amber-100 px-1.5 py-0.5 rounded">.env.local</code> và chạy{' '}
            <code className="bg-amber-100 px-1.5 py-0.5 rounded">supabase/schema.sql</code>.
          </div>
        </div>
      )}

      {/* Hero Product Banner */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              NỀN TẢNG LUYỆN THI TRẮC NGHIỆM ĐA MÔN
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Ôn luyện thông minh, bứt phá điểm số mọi môn học
            </h1>
            <p className="text-slate-600 text-sm sm:text-base">
              Hệ thống ngân hàng câu hỏi phân tầng 3 mức độ (Dễ – Trung bình – Khó), phòng thi bấm giờ chuyên nghiệp, tra cứu đáp án và kho tài liệu ôn tập tập trung.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
              <div className="text-xl sm:text-2xl font-extrabold text-red-700">{subjects.length}</div>
              <div className="text-xs text-slate-600">Môn thi</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
              <div className="text-xl sm:text-2xl font-extrabold text-emerald-700">{totalQuestions}</div>
              <div className="text-xs text-slate-600">Câu hỏi</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
              <div className="text-xl sm:text-2xl font-extrabold text-amber-600">{totalMaterials}</div>
              <div className="text-xs text-slate-600">Tài liệu</div>
            </div>
          </div>
        </div>

        {!profile && (
          <div className="mt-5 rounded-xl bg-slate-900 text-white px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm">
              <Lock className="w-4 h-4 text-amber-300 shrink-0" />
              <span>
                <strong>Chế độ Khách:</strong> Bạn có thể làm thử <strong>5–10 câu</strong> mỗi môn để xem điểm tổng.{' '}
                <strong className="text-amber-300">Đăng nhập miễn phí</strong> để xem chi tiết đáp án, thi full 50 câu/60 phút, tra cứu ngân hàng & tải tài liệu!
              </span>
            </div>
            <Link
              href="/auth"
              className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition shrink-0"
            >
              Đăng nhập / Đăng ký ngay
            </Link>
          </div>
        )}
      </section>

      {/* Search & Subject Grid */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">Danh sách môn thi hiện có</h2>
          <div className="flex items-center gap-2 w-full sm:w-80 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm tên môn học..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:border-red-600"
            />
          </div>
        </div>

        {filteredSubjects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
            {keyword.trim()
              ? `Không tìm thấy môn thi nào khớp với từ khóa "${keyword}".`
              : 'Hiện chưa có môn thi nào được mở công khai.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredSubjects.map((subject) => (
              <div
                key={subject.id}
                className="rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center text-xl font-extrabold shrink-0">
                      {subject.icon || '📚'}
                    </div>
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {!subject.is_published && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-700">
                          Đang ẩn
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                        {subject.question_count} câu
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-bold text-lg text-slate-900 leading-snug">{subject.title}</h3>
                    <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                      {subject.description || 'Bộ đề trắc nghiệm chuẩn hóa theo chương mục và độ khó.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-medium">
                      Dễ: {subject.easy_count}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 font-medium">
                      TB: {subject.medium_count}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-red-50 text-red-700 font-medium">
                      Khó: {subject.hard_count}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-semibold transition"
                  >
                    {profile ? 'Vào ôn thi' : 'Làm thử 10 câu'}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {profile?.role === 'admin' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-amber-900">
            <ShieldCheck className="w-5 h-5 text-amber-700 shrink-0" />
            <span>
              Bạn đang đăng nhập với quyền <strong>Quản trị viên</strong>. Bạn có thể thêm môn thi mới, import câu hỏi `.docx`, đăng tài liệu hoặc quản lý tài khoản.
            </span>
          </div>
          <Link
            href="/admin"
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm transition"
          >
            Mở trang Quản trị
          </Link>
        </div>
      )}
    </div>
  );
}
