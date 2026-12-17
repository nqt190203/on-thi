import { NextRequest, NextResponse } from 'next/server';
import { getFallbackQuestions } from '@/lib/catalog';
import { shuffleArray } from '@/lib/examEngine';
import { stripStudyNotes } from '@/lib/questionSanitizer';
import { createServerSupabase } from '@/lib/supabase/server';
import { clampTrialCount, sanitizeTrialQuestions } from '@/lib/trialGuard';
import type { TrialQuestion } from '@/types/quiz';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  let limit = 10;
  let quizId: string | null = null;
  try {
    const body = (await request.json()) as { count?: number; quizId?: string | null };
    if (typeof body.count === 'number') {
      limit = clampTrialCount(body.count);
    }
    if (typeof body.quizId === 'string' && UUID_REGEX.test(body.quizId) && !body.quizId.startsWith('00000000-')) {
      quizId = body.quizId;
    }
  } catch {
    limit = 10;
  }

  const supabase = await createServerSupabase();
  if (supabase) {
    let res = quizId
      ? await supabase.rpc('get_trial_questions', {
          p_slug: slug,
          p_limit: limit,
          p_quiz_id: quizId,
        })
      : await supabase.rpc('get_trial_questions', {
          p_slug: slug,
          p_limit: limit,
        });

    if (res.error && quizId) {
      // Fallback to legacy 2-arg signature before SQL migration runs
      res = await supabase.rpc('get_trial_questions', {
        p_slug: slug,
        p_limit: limit,
      });
    }

    if (!res.error && Array.isArray(res.data) && res.data.length > 0) {
      const cleaned = (res.data as TrialQuestion[]).map((q) => ({
        ...q,
        question: stripStudyNotes(q.question),
      }));
      return NextResponse.json({ questions: cleaned });
    }
  }

  if (slug === 'lich-su-dang') {
    const picked = shuffleArray(getFallbackQuestions());
    return NextResponse.json({ questions: sanitizeTrialQuestions(picked, limit) });
  }

  return NextResponse.json({ error: 'Không tìm thấy bài trắc nghiệm hoặc chưa có câu hỏi.' }, { status: 404 });
}
