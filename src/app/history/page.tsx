import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createServerSupabase, getCurrentUserProfile } from '@/lib/supabase/server';
import type { ExamAttemptItem } from '@/types/quiz';

export const dynamic = 'force-dynamic';

export default async function HistoryPage() {
  const { userId } = await getCurrentUserProfile();
  if (!userId) {
    redirect('/auth?next=/history');
  }

  const supabase = await createServerSupabase();
  let attempts: ExamAttemptItem[] = [];

  if (supabase) {
    const { data } = await supabase
      .from('exam_attempts')
      .select('id, user_id, subject_id, mode, total_questions, correct_count, score_10, duration_seconds, created_at, subjects(title, slug, icon)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50);

    attempts = (data as unknown as ExamAttemptItem[] | null) ?? [];
  }

  return (
    <div>
      <div className="hero-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text)' }}>
              📊 Lịch sử làm bài của bạn
            </h2>
            <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>
              Theo dõi tiến độ và điểm số qua các lần luyện đề.
            </p>
          </div>
          <Link href="/" className="btn btn-outline">
            ← Danh sách môn thi
          </Link>
        </div>
      </div>

      {attempts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>
            Bạn chưa hoàn thành bài thi nào.
          </p>
          <Link href="/" className="btn btn-primary">
            🚀 Chọn môn bắt đầu thi ngay
          </Link>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
          <table className="w-full text-sm text-left">
            <thead style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)', color: 'var(--text-muted)' }}>
              <tr>
                <th className="px-4 py-3 font-semibold">Môn học</th>
                <th className="px-4 py-3 font-semibold">Chế độ</th>
                <th className="px-4 py-3 font-semibold">Số câu đúng</th>
                <th className="px-4 py-3 font-semibold">Điểm (Thang 10)</th>
                <th className="px-4 py-3 font-semibold">Thời gian</th>
                <th className="px-4 py-3 font-semibold">Ngày thi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attempts.map((a) => {
                const mins = Math.floor(a.duration_seconds / 60);
                const secs = a.duration_seconds % 60;
                return (
                  <tr key={a.id}>
                    <td className="px-4 py-3 font-semibold">
                      {a.subjects ? (
                        <Link href={`/subjects/${a.subjects.slug}`} style={{ color: 'var(--text)' }}>
                          {a.subjects.icon} {a.subjects.title}
                        </Link>
                      ) : (
                        'Môn học'
                      )}
                    </td>
                    <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                      {a.mode === 'exam' ? '📝 Thi thử chuẩn' : a.mode === 'practice' ? '💡 Ôn tập' : '🎛️ Tùy chỉnh'}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {a.correct_count}/{a.total_questions}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="badge"
                        style={{
                          background: 'var(--primary-light)',
                          color: 'var(--primary-dark)',
                          border: '1px solid var(--primary-border)',
                        }}
                      >
                        {Number(a.score_10).toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                      ⏱️ {mins}p {secs}s
                    </td>
                    <td className="px-4 py-3" style={{ color: 'var(--text-muted)' }}>
                      {new Date(a.created_at).toLocaleString('vi-VN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
