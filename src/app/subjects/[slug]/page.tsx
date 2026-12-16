import { notFound } from 'next/navigation';
import { SubjectWorkspaceClient } from '@/components/SubjectWorkspaceClient';
import { fetchSubjectDetails } from '@/lib/catalog';
import { getCurrentUserProfile } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function SubjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { profile } = await getCurrentUserProfile();
  const isActiveMember = Boolean(profile && profile.is_active);
  const { subject, questions, materials } = await fetchSubjectDetails(slug, isActiveMember);

  if (!subject) {
    notFound();
  }

  return (
    <SubjectWorkspaceClient
      subject={subject}
      questions={questions}
      materials={materials}
      profile={profile}
    />
  );
}
