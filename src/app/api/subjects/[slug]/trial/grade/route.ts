import { NextRequest, NextResponse } from 'next/server';
import { getFallbackQuestions } from '@/lib/catalog';
import { createServerSupabase } from '@/lib/supabase/server';
import { gradeTrialAnswers, MAX_TRIAL_QUESTIONS } from '@/lib/trialGuard';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  let answers: Array<{ id: string; selected: number | null }> = [];
  let quizId: string | null = null;
  try {
    const body = (await request.json()) as {
      answers?: Array<{ id: string; selected: number | null }>;
      quizId?: string | null;
    };
    if (!Array.isArray(body.answers)) {
      return NextResponse.json({ error: 'Dữ liệu bài làm không hợp lệ.' }, { status: 400 });
    }
    answers = body.answers.slice(0, MAX_TRIAL_QUESTIONS);
    if (typeof body.quizId === 'string' && UUID_REGEX.test(body.quizId) && !body.quizId.startsWith('00000000-')) {
      quizId = body.quizId;
    }
  } catch {
    return NextResponse.json({ error: 'Body JSON không hợp lệ.' }, { status: 400 });
  }

  const supabase = await createServerSupabase();
  if (supabase) {
    let res = quizId
      ? await supabase.rpc('grade_trial_submission', {
          p_slug: slug,
          p_answers: answers,
          p_quiz_id: quizId,
        })
      : await supabase.rpc('grade_trial_submission', {
          p_slug: slug,
          p_answers: answers,
        });

    if (res.error && quizId) {
      res = await supabase.rpc('grade_trial_submission', {
        p_slug: slug,
        p_answers: answers,
      });
    }

    if (!res.error && res.data) {
      return NextResponse.json(res.data);
    }
  }

  if (slug === 'lich-su-dang') {
    const result = gradeTrialAnswers(getFallbackQuestions(), answers);
    return NextResponse.json(result);
  }

  return NextResponse.json({ error: 'Không thể chấm bài làm thử cho môn này.' }, { status: 404 });
}
