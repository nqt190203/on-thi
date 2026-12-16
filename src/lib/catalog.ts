import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { unstable_cache } from 'next/cache';
import rawSeedQuestions from '@/data/questions.json';
import { createServerSupabase, hasSupabaseEnv } from '@/lib/supabase/server';
import type { ChapterStat, MaterialItem, Question, SubjectCatalogItem } from '@/types/quiz';

const FALLBACK_SUBJECT_ID = '00000000-0000-0000-0000-000000000001';

export function getFallbackQuestions(): Question[] {
  return (rawSeedQuestions as Array<Omit<Question, 'id'> & { id: number | string }>).map((q) => ({
    ...q,
    id: String(q.id),
    subject_id: FALLBACK_SUBJECT_ID,
  }));
}

export function getFallbackCatalogItem(): SubjectCatalogItem {
  const qs = getFallbackQuestions();
  const chapMap = new Map<string, number>();
  for (const q of qs) {
    chapMap.set(q.chapter, (chapMap.get(q.chapter) ?? 0) + 1);
  }
  const chapters: ChapterStat[] = [...chapMap.entries()].map(([chapter, count]) => ({
    chapter,
    count,
  }));

  return {
    id: FALLBACK_SUBJECT_ID,
    slug: 'lich-su-dang',
    title: 'Lịch sử Đảng Cộng sản Việt Nam',
    description:
      'Ngân hàng 325 câu hỏi chuẩn hóa theo giáo trình Bộ GD&ĐT (Chương Nhập môn, Chương 1, 2, 3 & Tổng hợp).',
    icon: '★',
    is_published: true,
    question_count: qs.length,
    easy_count: qs.filter((q) => q.difficulty === 'easy').length,
    medium_count: qs.filter((q) => q.difficulty === 'medium').length,
    hard_count: qs.filter((q) => q.difficulty === 'hard').length,
    material_count: 1,
    chapters,
  };
}

export function getFallbackMaterials(): MaterialItem[] {
  return [
    {
      id: 'fallback-mat-1',
      subject_id: FALLBACK_SUBJECT_ID,
      title: 'Bản HTML Ôn Thi Offline (325 Câu Lịch Sử Đảng)',
      description: 'Tải về chạy trực tiếp trên trình duyệt không cần kết nối mạng.',
      file_url: '/downloads/On_Thi_Lich_Su_Dang_325_Cau.html',
      file_type: 'html',
      created_at: new Date().toISOString(),
    },
  ];
}

function mapCatalogRows(data: Array<Record<string, unknown>>): SubjectCatalogItem[] {
  return data.map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description ?? ''),
    icon: String(row.icon ?? '📚'),
    is_published: Boolean(row.is_published),
    question_count: Number(row.question_count ?? 0),
    easy_count: Number(row.easy_count ?? 0),
    medium_count: Number(row.medium_count ?? 0),
    hard_count: Number(row.hard_count ?? 0),
    material_count: Number(row.material_count ?? 0),
    chapters: Array.isArray(row.chapters) ? (row.chapters as ChapterStat[]) : [],
  }));
}

// Cached public catalog (30s TTL) so page transitions do not wait on heavy Postgres aggregation
const fetchCachedPublicCatalog = unstable_cache(
  async (): Promise<{ subjects: SubjectCatalogItem[]; usingFallback: boolean }> => {
    if (!hasSupabaseEnv()) {
      return { subjects: [getFallbackCatalogItem()], usingFallback: true };
    }
    const anon = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data, error } = await anon.rpc('get_subject_catalog');
    if (error || !data || data.length === 0) {
      return { subjects: [getFallbackCatalogItem()], usingFallback: true };
    }
    return {
      subjects: mapCatalogRows(data as Array<Record<string, unknown>>),
      usingFallback: false,
    };
  },
  ['public-subject-catalog-v1'],
  { revalidate: 30, tags: ['subject-catalog'] }
);

export async function fetchSubjectCatalog(includeHiddenForAdmin = false): Promise<{
  subjects: SubjectCatalogItem[];
  usingFallback: boolean;
}> {
  if (!includeHiddenForAdmin) {
    return fetchCachedPublicCatalog();
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    return { subjects: [getFallbackCatalogItem()], usingFallback: true };
  }

  const { data, error } = await supabase.rpc('get_subject_catalog');
  if (error || !data || data.length === 0) {
    return { subjects: [getFallbackCatalogItem()], usingFallback: true };
  }

  return {
    subjects: mapCatalogRows(data as Array<Record<string, unknown>>),
    usingFallback: false,
  };
}

export async function fetchSubjectDetails(
  slug: string,
  isAuthenticated: boolean,
  isAdmin = false
): Promise<{
  subject: SubjectCatalogItem | null;
  questions: Question[];
  materials: MaterialItem[];
  usingFallback: boolean;
}> {
  const { subjects, usingFallback } = await fetchSubjectCatalog(isAdmin);
  const subject = subjects.find((s) => s.slug === slug) ?? null;

  if (!subject) {
    return { subject: null, questions: [], materials: [], usingFallback };
  }

  if (usingFallback) {
    return {
      subject,
      questions: isAuthenticated ? getFallbackQuestions() : [],
      materials: isAuthenticated ? getFallbackMaterials() : [],
      usingFallback: true,
    };
  }

  if (!isAuthenticated) {
    return { subject, questions: [], materials: [], usingFallback: false };
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    return { subject, questions: [], materials: [], usingFallback: true };
  }

  const [{ data: qRows }, { data: mRows }] = await Promise.all([
    supabase
      .from('questions')
      .select('id, subject_id, chapter, section, question, options, correct, difficulty')
      .eq('subject_id', subject.id)
      .order('created_at', { ascending: true }),
    supabase
      .from('materials')
      .select('id, subject_id, title, description, file_url, file_type, created_at')
      .eq('subject_id', subject.id)
      .order('created_at', { ascending: false }),
  ]);

  return {
    subject,
    questions: (qRows as Question[] | null) ?? [],
    materials: (mRows as MaterialItem[] | null) ?? [],
    usingFallback: false,
  };
}
