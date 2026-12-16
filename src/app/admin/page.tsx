import { redirect } from 'next/navigation';
import { AdminDashboardClient } from '@/components/admin/AdminDashboardClient';
import { fetchSubjectCatalog } from '@/lib/catalog';
import { getCurrentUserProfile } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const { profile } = await getCurrentUserProfile();
  if (!profile) {
    redirect('/auth?next=/admin');
  }
  if (profile.role !== 'admin' || !profile.is_active) {
    redirect('/');
  }

  const { subjects } = await fetchSubjectCatalog(true);

  return <AdminDashboardClient initialSubjects={subjects} profile={profile} />;
}
