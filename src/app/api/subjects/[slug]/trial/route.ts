import { NextRequest, NextResponse } from 'next/server';
import { getFallbackQuestions } from '@/lib/catalog';
import { shuffleArray } from '@/lib/examEngine';
import { createServerSupabase } from '@/lib/supabase/server';
import { clampTrialCount, sanitizeTrialQuestions } from '@/lib/trialGuard';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  let limit = 10;
  try {
    const body = (await request.json()) as { count?: number };
    if (typeof body.count === 'number') {
      limit = clampTrialCount(body.count);
    }
  } catch {
    limit = 10;
  }

  const supabase = await createServerSupabase();
  if (supabase) {
    const { data, error } = await supabase.rpc('get_trial_questions', {
      p_slug: slug,
      p_limit: limit,
    });

    if (!error && Array.isArray(data) && data.length > 0) {
      return NextResponse.json({ questions: data });
    }
  }

  if (slug === 'lich-su-dang') {
    const picked = shuffleArray(getFallbackQuestions());
    return NextResponse.json({ questions: sanitizeTrialQuestions(picked, limit) });
  }

  return NextResponse.json({ error: 'Không tìm thấy môn học hoặc chưa có câu hỏi.' }, { status: 404 });
}
