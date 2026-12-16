import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, Award, Clock, GraduationCap, History } from 'lucide-react';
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
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Lịch sử làm bài của bạn</h2>
            <p className="text-sm text-slate-500">Theo dõi tiến độ và điểm số qua các lần luyện đề.</p>
          </div>
        </div>
        <Link href="/" className="btn btn-outline">
          <ArrowLeft className="w-4 h-4" />
          <span>Danh sách môn thi</span>
        </Link>
      </div>

      {attempts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-3">
          <Award className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm text-slate-500">Bạn chưa hoàn thành bài thi nào.</p>
          <Link href="/" className="btn btn-primary">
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
                        <Link
                          href={`/subjects/${a.subjects.slug}`}
                          className="inline-flex items-center gap-2 hover:text-red-700"
                        >
                          <GraduationCap className="w-4 h-4 text-rose-700" />
                          <span>{a.subjects.title}</span>
                        </Link>
                      ) : (
                        'Môn học'
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {a.mode === 'exam' ? 'Thi thử Tiêu chuẩn' : a.mode === 'practice' ? 'Ôn tập nhanh' : 'Tùy chỉnh'}
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {a.correct_count}/{a.total_questions}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-red-700 border border-rose-200">
                        {Number(a.score_10).toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {mins}p {secs}s
                      </span>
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
