import { cache } from 'react';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Profile } from '@/types/quiz';

type CookieToSet = { name: string; value: string; options: CookieOptions };

export function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('your-project-id')
  );
}

export async function createServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return null;
  }

  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Component read-only context
        }
      },
    },
  });
}

// Deduplicated per-request via React cache() so RootLayout and Page do not double-fetch
export const getCurrentUserProfile = cache(async (): Promise<{
  userId: string | null;
  profile: Profile | null;
}> => {
  const supabase = await createServerSupabase();
  if (!supabase) return { userId: null, profile: null };

  const { data: claimsData, error: claimsErr } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  if (claimsErr || !claims?.sub) {
    return { userId: null, profile: null };
  }

  const userId = claims.sub;
  const { data: profile } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, is_active, created_at')
    .eq('id', userId)
    .single();

  const rawProfile = (profile as Profile | null) ?? null;
  if (!rawProfile) {
    return { userId, profile: null };
  }

  const userMeta = claims.user_metadata as Record<string, unknown> | undefined;
  const metaName =
    typeof userMeta?.full_name === 'string' && userMeta.full_name.trim()
      ? userMeta.full_name.trim()
      : rawProfile.full_name;

  return {
    userId,
    profile: {
      ...rawProfile,
      full_name: metaName,
    },
  };
});
