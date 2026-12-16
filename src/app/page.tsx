import { HomeCatalogClient } from '@/components/HomeCatalogClient';
import { fetchSubjectCatalog } from '@/lib/catalog';
import { getCurrentUserProfile } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { profile } = await getCurrentUserProfile();
  const isAdmin = Boolean(profile?.role === 'admin' && profile.is_active);
  const { subjects, usingFallback } = await fetchSubjectCatalog(isAdmin);

  return (
    <HomeCatalogClient
      subjects={subjects}
      profile={profile}
      usingFallback={usingFallback}
    />
  );
}
