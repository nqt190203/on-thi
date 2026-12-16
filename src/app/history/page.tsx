import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Clock, Award, ArrowLeft } from 'lucide-react';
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Lịch sử làm bài của bạn</h1>
          <p className="text-sm text-slate-600">Theo dõi tiến độ và điểm số qua các lần luyện đề.</p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Danh sách môn thi
        </Link>
      </div>

      {attempts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <Award className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-slate-600 text-sm">Bạn chưa hoàn thành bài thi nào.</p>
          <Link
            href="/"
            className="inline-block px-4 py-2 rounded-xl bg-red-700 text-white text-sm font-semibold"
          >
            Chọn môn bắt đầu thi ngay
          </Link>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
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
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {a.subjects ? (
                        <Link href={`/subjects/${a.subjects.slug}`} className="hover:text-red-700">
                          {a.subjects.icon} {a.subjects.title}
                        </Link>
                      ) : (
                        'Môn học'
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {a.mode === 'exam' ? 'Thi thử chuẩn' : a.mode === 'practice' ? 'Ôn tập' : 'Tùy chỉnh'}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      {a.correct_count}/{a.total_questions}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-0.5 rounded-full font-bold bg-red-50 text-red-700 border border-red-200">
                        {Number(a.score_10).toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {mins}p {secs}s
                    </td>
                    <td className="px-4 py-3 text-slate-500">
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
