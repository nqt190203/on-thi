import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { getCurrentUserProfile } from '@/lib/supabase/server';

export async function POST() {
  const { profile } = await getCurrentUserProfile();
  if (!profile || profile.role !== 'admin' || !profile.is_active) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  revalidateTag('subject-catalog', { expire: 0 });
  revalidatePath('/');
  revalidatePath('/subjects/[slug]', 'page');
  return NextResponse.json({ revalidated: true });
}
