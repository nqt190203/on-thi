import { HomeCatalogClient } from '@/components/HomeCatalogClient';
import { fetchSubjectCatalog } from '@/lib/catalog';
import { getCurrentUserProfile } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [{ profile }, publicCatalog] = await Promise.all([
    getCurrentUserProfile(),
    fetchSubjectCatalog(false),
  ]);

  const isAdmin = Boolean(profile?.role === 'admin' && profile.is_active);
  const { subjects, usingFallback } = isAdmin
    ? await fetchSubjectCatalog(true)
    : publicCatalog;

  return (
    <HomeCatalogClient
      subjects={subjects}
      profile={profile}
      usingFallback={usingFallback}
    />
  );
}
