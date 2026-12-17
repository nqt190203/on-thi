import { redirect } from 'next/navigation';
import { AccountAndHistoryClient } from '@/components/AccountAndHistoryClient';
import { createServerSupabase, getCurrentUserProfile } from '@/lib/supabase/server';
import type { ExamAttemptItem } from '@/types/quiz';

export const dynamic = 'force-dynamic';

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ tab }, { userId, profile }] = await Promise.all([
    searchParams,
    getCurrentUserProfile(),
  ]);

  if (!userId || !profile) {
    redirect('/auth?next=/history');
  }

  const supabase = await createServerSupabase();
  let attempts: ExamAttemptItem[] = [];

  if (supabase) {
    const { data, error } = await supabase
      .from('exam_attempts')
      .select(
        'id, user_id, subject_id, quiz_id, mode, total_questions, correct_count, score_10, duration_seconds, created_at, subjects(title, slug, icon), quizzes(title, slug)'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(200);

    if (!error && data) {
      attempts = data as unknown as ExamAttemptItem[];
    } else {
      // Fallback query if quizzes join isn't available yet
      const { data: legacyData } = await supabase
        .from('exam_attempts')
        .select(
          'id, user_id, subject_id, mode, total_questions, correct_count, score_10, duration_seconds, created_at, subjects(title, slug, icon)'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(200);
      attempts = (legacyData as unknown as ExamAttemptItem[] | null) ?? [];
    }
  }

  return (
    <AccountAndHistoryClient
      profile={profile}
      attempts={attempts}
      initialTab={tab === 'account' ? 'account' : 'history'}
    />
  );
}
