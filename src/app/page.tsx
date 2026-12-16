import { HomeCatalogClient } from '@/components/HomeCatalogClient';
import { fetchSubjectCatalog } from '@/lib/catalog';
import { getCurrentUserProfile } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [{ subjects, usingFallback }, { profile }] = await Promise.all([
    fetchSubjectCatalog(),
    getCurrentUserProfile(),
  ]);

  return (
    <HomeCatalogClient
      subjects={subjects}
      profile={profile}
      usingFallback={usingFallback}
    />
  );
}
