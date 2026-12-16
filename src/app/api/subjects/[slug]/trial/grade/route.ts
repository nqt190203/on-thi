import { NextRequest, NextResponse } from 'next/server';
import { getFallbackQuestions } from '@/lib/catalog';
import { createServerSupabase } from '@/lib/supabase/server';
import { gradeTrialAnswers, MAX_TRIAL_QUESTIONS } from '@/lib/trialGuard';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  let answers: Array<{ id: string; selected: number | null }> = [];
  try {
    const body = (await request.json()) as {
      answers?: Array<{ id: string; selected: number | null }>;
    };
    if (!Array.isArray(body.answers)) {
      return NextResponse.json({ error: 'Dữ liệu bài làm không hợp lệ.' }, { status: 400 });
    }
    answers = body.answers.slice(0, MAX_TRIAL_QUESTIONS);
  } catch {
    return NextResponse.json({ error: 'Body JSON không hợp lệ.' }, { status: 400 });
  }

  const supabase = await createServerSupabase();
  if (supabase) {
    const { data, error } = await supabase.rpc('grade_trial_submission', {
      p_slug: slug,
      p_answers: answers,
    });

    if (!error && data) {
      return NextResponse.json(data);
    }
  }

  if (slug === 'lich-su-dang') {
    const result = gradeTrialAnswers(getFallbackQuestions(), answers);
    return NextResponse.json(result);
  }

  return NextResponse.json({ error: 'Không thể chấm bài làm thử cho môn này.' }, { status: 404 });
}
