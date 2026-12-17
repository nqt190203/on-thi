import { unstable_cache } from 'next/cache';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import rawSeedQuestions from '@/data/questions.json';
import { stripStudyNotes } from '@/lib/questionSanitizer';
import { createServerSupabase, hasSupabaseEnv } from '@/lib/supabase/server';
import type { ChapterStat, MaterialItem, Question, QuizItem, SubjectCatalogItem } from '@/types/quiz';

const FALLBACK_SUBJECT_ID = '00000000-0000-0000-0000-000000000001';
const FALLBACK_QUIZ_ID = '00000000-0000-0000-0000-000000000101';

export function getFallbackQuestions(): Question[] {
  return (rawSeedQuestions as Array<Omit<Question, 'id'> & { id: number | string }>).map((q) => ({
    ...q,
    id: String(q.id),
    subject_id: FALLBACK_SUBJECT_ID,
    quiz_id: FALLBACK_QUIZ_ID,
    question: stripStudyNotes(q.question),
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
    quiz_count: 1,
    material_count: 1,
    chapters,
  };
}

export function getFallbackQuizItem(): QuizItem {
  const subject = getFallbackCatalogItem();
  return {
    id: FALLBACK_QUIZ_ID,
    subject_id: FALLBACK_SUBJECT_ID,
    slug: 'bo-de-chuan',
    title: 'Bộ đề Tổng hợp Lịch sử Đảng (325 câu)',
    description: 'Bộ câu hỏi chuẩn hóa được sắp xếp theo chương mục và 3 cấp độ khó.',
    source_note: 'Giáo trình chuẩn Bộ GD&ĐT',
    is_published: true,
    question_count: subject.question_count,
    chapters: subject.chapters,
  };
}

export function buildLegacyDefaultQuiz(subject: SubjectCatalogItem): QuizItem {
  return {
    id: `legacy-default-${subject.id}`,
    subject_id: subject.id,
    slug: 'bo-de-chuan',
    title:
      subject.slug === 'lich-su-dang'
        ? 'Bộ đề Tổng hợp Lịch sử Đảng (325 câu)'
        : `Bộ đề tổng hợp - ${subject.title}`,
    description: subject.description || 'Bộ câu hỏi trắc nghiệm chuẩn hóa theo chương mục.',
    source_note: 'Ngân hàng câu hỏi tổng hợp',
    is_published: true,
    question_count: subject.question_count,
    chapters: subject.chapters,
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
    quiz_count: Number(row.quiz_count ?? (Number(row.question_count ?? 0) > 0 ? 1 : 0)),
    material_count: Number(row.material_count ?? 0),
    chapters: Array.isArray(row.chapters) ? (row.chapters as ChapterStat[]) : [],
  }));
}

function mapQuizRows(data: Array<Record<string, unknown>>): QuizItem[] {
  return data.map((row) => ({
    id: String(row.id),
    subject_id: String(row.subject_id),
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description ?? ''),
    source_note: String(row.source_note ?? ''),
    is_published: Boolean(row.is_published),
    question_count: Number(row.question_count ?? 0),
    chapters: Array.isArray(row.chapters) ? (row.chapters as ChapterStat[]) : [],
  }));
}

const getCachedPublicCatalog = unstable_cache(
  async (): Promise<SubjectCatalogItem[]> => {
    const anon = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data, error } = await anon.rpc('get_subject_catalog');
    if (error) {
      throw new Error(error.message);
    }
    return mapCatalogRows((data as Array<Record<string, unknown>>) ?? []);
  },
  ['public-subject-catalog-v3'],
  { tags: ['subject-catalog'], revalidate: 300 }
);

const getCachedPublicQuizzes = unstable_cache(
  async (slug: string): Promise<QuizItem[]> => {
    const anon = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    const { data, error } = await anon.rpc('get_subject_quizzes', { p_slug: slug });
    if (error) {
      throw new Error(error.message);
    }
    return mapQuizRows((data as Array<Record<string, unknown>>) ?? []);
  },
  ['public-subject-quizzes-v3'],
  { tags: ['subject-catalog'], revalidate: 300 }
);

export async function fetchSubjectCatalog(includeHiddenForAdmin = false): Promise<{
  subjects: SubjectCatalogItem[];
  usingFallback: boolean;
}> {
  if (!hasSupabaseEnv()) {
    return { subjects: [getFallbackCatalogItem()], usingFallback: true };
  }

  if (!includeHiddenForAdmin) {
    try {
      const subjects = await getCachedPublicCatalog();
      return { subjects, usingFallback: false };
    } catch {
      return { subjects: [getFallbackCatalogItem()], usingFallback: true };
    }
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    return { subjects: [getFallbackCatalogItem()], usingFallback: true };
  }

  const { data, error } = await supabase.rpc('get_subject_catalog');
  if (error) {
    return { subjects: [getFallbackCatalogItem()], usingFallback: true };
  }

  return {
    subjects: mapCatalogRows((data as Array<Record<string, unknown>>) ?? []),
    usingFallback: false,
  };
}

export async function fetchSubjectQuizzes(
  slug: string,
  includeHiddenForAdmin = false,
  fallbackSubject?: SubjectCatalogItem
): Promise<{
  quizzes: QuizItem[];
  legacyMode: boolean;
}> {
  if (!hasSupabaseEnv()) {
    return {
      quizzes: fallbackSubject?.slug === 'lich-su-dang' || slug === 'lich-su-dang' ? [getFallbackQuizItem()] : [],
      legacyMode: false,
    };
  }

  if (!includeHiddenForAdmin) {
    try {
      const quizzes = await getCachedPublicQuizzes(slug);
      return { quizzes, legacyMode: false };
    } catch {
      return {
        quizzes: fallbackSubject && fallbackSubject.question_count > 0 ? [buildLegacyDefaultQuiz(fallbackSubject)] : [],
        legacyMode: true,
      };
    }
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    return {
      quizzes: fallbackSubject ? [buildLegacyDefaultQuiz(fallbackSubject)] : [],
      legacyMode: true,
    };
  }

  const { data, error } = await supabase.rpc('get_subject_quizzes', { p_slug: slug });
  if (error) {
    return {
      quizzes: fallbackSubject && fallbackSubject.question_count > 0 ? [buildLegacyDefaultQuiz(fallbackSubject)] : [],
      legacyMode: true,
    };
  }

  return {
    quizzes: mapQuizRows((data as Array<Record<string, unknown>>) ?? []),
    legacyMode: false,
  };
}

export async function fetchSubjectDetails(
  slug: string,
  isAuthenticated: boolean,
  isAdmin = false
): Promise<{
  subject: SubjectCatalogItem | null;
  quizzes: QuizItem[];
  questions: Question[];
  materials: MaterialItem[];
  usingFallback: boolean;
}> {
  const [{ subjects, usingFallback }, quizRes] = await Promise.all([
    fetchSubjectCatalog(isAdmin),
    fetchSubjectQuizzes(slug, isAdmin),
  ]);

  const subject = subjects.find((s) => s.slug === slug) ?? null;

  if (!subject) {
    return { subject: null, quizzes: [], questions: [], materials: [], usingFallback };
  }

  if (usingFallback) {
    return {
      subject,
      quizzes: [getFallbackQuizItem()],
      questions: isAuthenticated ? getFallbackQuestions() : [],
      materials: isAuthenticated ? getFallbackMaterials() : [],
      usingFallback: true,
    };
  }

  const quizzes =
    quizRes.legacyMode && quizRes.quizzes.length === 0 && subject.question_count > 0
      ? [buildLegacyDefaultQuiz(subject)]
      : quizRes.quizzes;
  const legacyMode = quizRes.legacyMode;

  if (!isAuthenticated) {
    return { subject, quizzes, questions: [], materials: [], usingFallback: false };
  }

  const supabase = await createServerSupabase();
  if (!supabase) {
    return { subject, quizzes, questions: [], materials: [], usingFallback: true };
  }

  const questionQuery = legacyMode
    ? supabase
        .from('questions')
        .select('id, subject_id, chapter, section, question, options, correct, difficulty')
        .eq('subject_id', subject.id)
        .order('created_at', { ascending: true })
    : supabase
        .from('questions')
        .select('id, subject_id, quiz_id, chapter, section, question, options, correct, difficulty')
        .eq('subject_id', subject.id)
        .order('created_at', { ascending: true });

  const [{ data: qRows, error: qErr }, { data: mRows }] = await Promise.all([
    questionQuery,
    supabase
      .from('materials')
      .select('id, subject_id, title, description, file_url, file_type, created_at')
      .eq('subject_id', subject.id)
      .order('created_at', { ascending: false }),
  ]);

  let finalRows = (qRows as Question[] | null) ?? [];
  if (qErr && !legacyMode) {
    const { data: legacyRows } = await supabase
      .from('questions')
      .select('id, subject_id, chapter, section, question, options, correct, difficulty')
      .eq('subject_id', subject.id)
      .order('created_at', { ascending: true });
    finalRows = (legacyRows as Question[] | null) ?? [];
  }

  const sanitizedQuestions = finalRows.map((q) => ({
    ...q,
    quiz_id: q.quiz_id ?? (quizzes[0]?.id ?? null),
    question: stripStudyNotes(q.question),
  }));

  return {
    subject,
    quizzes,
    questions: sanitizedQuestions,
    materials: (mRows as MaterialItem[] | null) ?? [],
    usingFallback: false,
  };
}
