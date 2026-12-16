'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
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
  const totalEasy = subjects.reduce((acc, s) => acc + s.easy_count, 0);
  const totalMedium = subjects.reduce((acc, s) => acc + s.medium_count, 0);
  const totalHard = subjects.reduce((acc, s) => acc + s.hard_count, 0);

  return (
    <div>
      {usingFallback && (
        <div className="notice-banner notice-banner-warn" style={{ marginBottom: 20 }}>
          <span>
            ⚠️ <strong>Chế độ Dữ liệu Mẫu (Chưa kết nối Supabase):</strong> Bạn vẫn có thể làm thử môn{' '}
            <strong>Lịch sử Đảng (325 câu)</strong>. Để bật Đăng nhập/Đăng ký & Quản trị Admin thật, hãy kiểm tra cấu hình{' '}
            <code>.env.local</code> và chạy <code>supabase/schema.sql</code>.
          </span>
        </div>
      )}

      {/* Hero Card - Exact match to original Gemini Web */}
      <div className="hero-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text)' }}>
              Hệ thống Luyện đề &amp; Thi thử Trắc nghiệm Đa môn
            </h2>
            <p style={{ color: 'var(--text-muted)', marginTop: 4, maxWidth: 740 }}>
              Toàn bộ ngân hàng câu hỏi và đáp án chuẩn hóa được phân loại theo từng môn học, từng chương và 3 cấp độ nhận thức (Dễ – Trung bình – Khó).
            </p>
          </div>
          {subjects[0] && (
            <Link href={`/subjects/${subjects[0].slug}`} className="btn btn-primary btn-lg">
              ⚡ {profile ? `Vào thi nhanh: ${subjects[0].title}` : 'Làm thử ngay (5–10 câu)'}
            </Link>
          )}
        </div>

        <div className="stats-strip">
          <div className="stat-box">
            <div className="num">{subjects.length}</div>
            <div className="lbl">Tổng số môn thi</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#0f172a' }}>{totalQuestions}</div>
            <div className="lbl">Tổng số câu hỏi</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#15803d' }}>{totalEasy}</div>
            <div className="lbl">Mức độ Dễ (Nhận biết)</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#d97706' }}>{totalMedium}</div>
            <div className="lbl">Mức độ Trung bình (Thông hiểu)</div>
          </div>
          <div className="stat-box">
            <div className="num" style={{ color: '#dc2626' }}>{totalHard}</div>
            <div className="lbl">Mức độ Khó (Vận dụng)</div>
          </div>
        </div>

        {!profile && (
          <div className="notice-banner notice-banner-warn" style={{ marginTop: 20 }}>
            <span>
              🔒 <strong>Chế độ Khách:</strong> Bạn có thể làm thử <strong>5–10 câu</strong> mỗi môn để xem điểm tổng.{' '}
              <strong>Đăng nhập miễn phí</strong> để xem chi tiết đáp án, thi 50 câu/60 phút, tra cứu ngân hàng đề &amp; tải tài liệu.
            </span>
            <Link href="/auth" className="btn btn-primary">
              🔐 Đăng nhập / Đăng ký ngay
            </Link>
          </div>
        )}
      </div>

      {/* Subject List Toolbar & Cards */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div className="card-title" style={{ marginBottom: 0 }}>
            📚 Danh sách môn thi hiện có ({filteredSubjects.length})
          </div>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="🔍 Nhập tên môn thi để tìm nhanh..."
            className="field-input"
            style={{ maxWidth: 340 }}
          />
        </div>
      </div>

      {filteredSubjects.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>
          {keyword.trim()
            ? `Không tìm thấy môn thi nào khớp với từ khóa "${keyword}".`
            : 'Hiện chưa có môn thi nào được mở công khai.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSubjects.map((subject) => (
            <div
              key={subject.id}
              className="card"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 10,
                      background: 'var(--primary-light)',
                      border: '1px solid var(--primary-border)',
                      color: 'var(--primary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 20,
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {subject.icon || '📚'}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    {!subject.is_published && <span className="badge badge-gray">Đang ẩn</span>}
                    <span
                      className="badge"
                      style={{
                        background: 'var(--primary-light)',
                        color: 'var(--primary-dark)',
                        border: '1px solid var(--primary-border)',
                      }}
                    >
                      {subject.question_count} câu
                    </span>
                  </div>
                </div>

                <div>
                  <h3 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--text)' }}>
                    {subject.title}
                  </h3>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {subject.description || 'Bộ đề trắc nghiệm chuẩn hóa theo chương mục và độ khó.'}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="badge badge-easy">Dễ: {subject.easy_count}</span>
                  <span className="badge badge-medium">TB: {subject.medium_count}</span>
                  <span className="badge badge-hard">Khó: {subject.hard_count}</span>
                </div>
              </div>

              <div
                style={{
                  paddingTop: 14,
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  📑 {subject.chapters.length} phần • 📄 {subject.material_count} tài liệu
                </div>
                <Link href={`/subjects/${subject.slug}`} className="btn btn-primary">
                  {profile ? '🚀 Vào ôn thi →' : '⚡ Làm thử →'}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {profile?.role === 'admin' && (
        <div className="notice-banner notice-banner-primary" style={{ marginTop: 24 }}>
          <span>
            ⚙️ <strong>Quyền Quản trị viên:</strong> Bạn có thể thêm môn thi mới, import câu hỏi <code>.docx</code>, đăng tài liệu và quản lý tài khoản.
          </span>
          <Link href="/admin" className="btn btn-primary">
            ⚙️ Mở trang Quản trị
          </Link>
        </div>
      )}
    </div>
  );
}
