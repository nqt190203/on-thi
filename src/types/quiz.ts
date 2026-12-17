export type Difficulty = 'easy' | 'medium' | 'hard';
export type UserRole = 'user' | 'admin';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface ChapterStat {
  chapter: string;
  count: number;
}

export interface QuizItem {
  id: string;
  subject_id: string;
  slug: string;
  title: string;
  description: string;
  source_note: string;
  is_published: boolean;
  question_count: number;
  chapters: ChapterStat[];
}

export interface SubjectCatalogItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  is_published: boolean;
  question_count: number;
  quiz_count: number;
  easy_count?: number;
  medium_count?: number;
  hard_count?: number;
  material_count: number;
  chapters: ChapterStat[];
}

export interface Question {
  id: string;
  subject_id?: string;
  quiz_id?: string | null;
  chapter: string;
  section: string;
  question: string;
  options: [string, string, string, string] | string[];
  correct: number;
  difficulty: Difficulty;
}

export interface TrialQuestion {
  id: string;
  chapter: string;
  section: string;
  question: string;
  options: string[];
  difficulty: Difficulty;
}

export interface ExamQuestion extends TrialQuestion {
  correct?: number;
  displayOptions: string[];
  displayCorrect: number;
}

export interface MaterialItem {
  id: string;
  subject_id: string;
  title: string;
  description: string;
  file_url: string;
  file_type: string;
  created_at: string;
}

export interface ExamAttemptItem {
  id: string;
  user_id: string;
  subject_id: string;
  quiz_id?: string | null;
  mode: string;
  total_questions: number;
  correct_count: number;
  score_10: number;
  duration_seconds: number;
  created_at: string;
  subjects?: { title: string; slug: string; icon: string } | null;
  quizzes?: { title: string; slug: string } | null;
}

export interface GradeResult {
  correctCount: number;
  wrongCount: number;
  total: number;
  score10: string;
  percent: number;
  usedMin: number;
  usedSec: number;
  diffStats: Record<Difficulty, { label: string; total: number; correct: number }>;
  chapStats: Record<string, { total: number; correct: number }>;
}

export interface TrialGradeResult {
  total: number;
  correctCount: number;
  score10: string;
  percent: number;
}
