import { notFound } from 'next/navigation';
import { SubjectWorkspaceClient } from '@/components/SubjectWorkspaceClient';
import { fetchSubjectDetails } from '@/lib/catalog';
import { getCurrentUserProfile } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function SubjectPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ quiz?: string }>;
}) {
  const [{ slug }, { quiz }] = await Promise.all([params, searchParams]);

  // Run auth check and cached public subject/quizzes lookup concurrently
  const [{ profile }, publicPreview] = await Promise.all([
    getCurrentUserProfile(),
    fetchSubjectDetails(slug, false, false),
  ]);

  const isActiveMember = Boolean(profile && profile.is_active);
  const isAdmin = Boolean(profile?.role === 'admin' && profile.is_active);

  const { subject, quizzes, questions, materials } = isActiveMember
    ? await fetchSubjectDetails(slug, true, isAdmin)
    : publicPreview;

  if (!subject) {
    notFound();
  }

  return (
    <SubjectWorkspaceClient
      subject={subject}
      quizzes={quizzes}
      questions={questions}
      materials={materials}
      profile={profile}
      initialQuizSlug={quiz ?? null}
    />
  );
}
