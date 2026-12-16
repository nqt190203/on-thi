'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Library } from 'lucide-react';
import {
  buildExamQuestions,
  gradeExam,
  shuffleArray,
  type DiffPreset,
  type OrderMode,
} from '@/lib/examEngine';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type {
  ExamQuestion,
  GradeResult,
  MaterialItem,
  Profile,
  Question,
  SubjectCatalogItem,
} from '@/types/quiz';
import { BankAndMaterialsView } from './exam/BankAndMaterialsView';
import { ExamRunner } from './exam/ExamRunner';
import { ExamSetupPanel } from './exam/ExamSetupPanel';
import { GuestTrialView } from './exam/GuestTrialView';
import { ResultDashboard } from './exam/ResultDashboard';

interface Props {
  subject: SubjectCatalogItem;
  questions: Question[];
  materials: MaterialItem[];
  profile: Profile | null;
}

export function SubjectWorkspaceClient({ subject, questions, materials, profile }: Props) {
  const allChapters = subject.chapters.map((c) => c.chapter);

  const [tab, setTab] = useState<'exam' | 'bank'>('exam');
  const [view, setView] = useState<'setup' | 'running' | 'result'>('setup');

  const [selectedMode, setSelectedMode] = useState<'exam' | 'practice' | 'custom'>('exam');
  const [count, setCount] = useState(Math.min(50, subject.question_count || 50));
  const [minutes, setMinutes] = useState(60);
  const [orderMode, setOrderMode] = useState<OrderMode>('progressive');
  const [preset, setPreset] = useState<DiffPreset>('balanced');
  const [customRatios, setCustomRatios] = useState({ easy: 40, medium: 40, hard: 20 });
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [selectedChapters, setSelectedChapters] = useState<string[]>(allChapters);

  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<Array<number | null>>([]);
  const [flaggedSet, setFlaggedSet] = useState<Set<number>>(new Set());
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsRemaining, setSecondsRemaining] = useState(3600);
  const [totalSecondsAllocated, setTotalSecondsAllocated] = useState(3600);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [gradeResult, setGradeResult] = useState<GradeResult | null>(null);

  // Refs avoid tearing down setInterval and keydown listeners on every 1-second tick
  const latestStateRef = useRef({
    examQuestions,
    userAnswers,
    secondsRemaining,
    totalSecondsAllocated,
    selectedMode,
  });
  latestStateRef.current = {
    examQuestions,
    userAnswers,
    secondsRemaining,
    totalSecondsAllocated,
    selectedMode,
  };

  const submitExam = useCallback(async () => {
    const snap = latestStateRef.current;
    setIsSubmitted(true);
    const res = gradeExam(
      snap.examQuestions,
      snap.userAnswers,
      snap.totalSecondsAllocated,
      snap.secondsRemaining
    );
    setGradeResult(res);
    setView('result');

    if (profile && isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        await supabase.from('exam_attempts').insert({
          user_id: profile.id,
          subject_id: subject.id,
          mode: snap.selectedMode,
          total_questions: res.total,
          correct_count: res.correctCount,
          score_10: Number(res.score10),
          duration_seconds: res.usedMin * 60 + res.usedSec,
        });
      } catch {
        // Keep grading responsive even if attempt log insert fails
      }
    }
  }, [profile, subject.id]);

  useEffect(() => {
    if (view !== 'running' || isSubmitted) return;
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          void submitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [view, isSubmitted, submitExam]);

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (isSubmitted) return;
      setUserAnswers((prev) => {
        if (selectedMode === 'practice' && prev[currentIdx] !== null) return prev;
        const next = [...prev];
        next[currentIdx] = optIdx;
        return next;
      });
    },
    [currentIdx, isSubmitted, selectedMode]
  );

  const handleClearChoice = useCallback(() => {
    if (isSubmitted) return;
    setUserAnswers((prev) => {
      const next = [...prev];
      next[currentIdx] = null;
      return next;
    });
  }, [currentIdx, isSubmitted]);

  const handleToggleFlag = useCallback(() => {
    setFlaggedSet((prev) => {
      const next = new Set(prev);
      if (next.has(currentIdx)) next.delete(currentIdx);
      else next.add(currentIdx);
      return next;
    });
  }, [currentIdx]);

  const handleConfirmSubmit = useCallback(() => {
    const unanswered = userAnswers.filter((a) => a === null).length;
    const msg =
      unanswered > 0
        ? `Bạn còn ${unanswered} câu chưa trả lời. Bạn có chắc chắn muốn nộp bài không?`
        : 'Bạn đã hoàn thành tất cả câu hỏi. Xác nhận nộp bài và xem điểm?';
    if (confirm(msg)) void submitExam();
  }, [submitExam, userAnswers]);

  const handleBackToResult = useCallback(() => setView('result'), []);

  function launchExam(built: ExamQuestion[], mins: number) {
    setExamQuestions(built);
    setUserAnswers(new Array(built.length).fill(null));
    setFlaggedSet(new Set());
    setCurrentIdx(0);
    setIsSubmitted(false);
    setGradeResult(null);
    const totalSec = Math.max(1, mins) * 60;
    setTotalSecondsAllocated(totalSec);
    setSecondsRemaining(totalSec);
    setView('running');
  }

  function handleStartQuick() {
    setSelectedMode('exam');
    const built = buildExamQuestions(questions, {
      selectedChapters: allChapters,
      requestedCount: Math.min(50, questions.length),
      orderMode: 'progressive',
      preset: 'balanced',
      shuffleOptions: true,
    });
    if (built.length === 0) return;
    launchExam(built, 60);
  }

  function handleStartCustom() {
    if (selectedChapters.length === 0) {
      alert('Vui lòng chọn ít nhất 1 chương/chuyên đề!');
      return;
    }
    const built = buildExamQuestions(questions, {
      selectedChapters,
      requestedCount: count,
      orderMode,
      preset,
      customRatios,
      shuffleOptions,
    });
    if (built.length === 0) {
      alert('Không có câu hỏi phù hợp với bộ lọc đã chọn!');
      return;
    }
    launchExam(built, minutes);
  }

  function handleRetryWrong() {
    const wrong = examQuestions.filter((q, idx) => userAnswers[idx] !== q.displayCorrect);
    if (wrong.length === 0) return;
    const rebuilt: ExamQuestion[] = wrong.map((q) => {
      const origCorrect = q.correct ?? 0;
      const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === origCorrect }));
      const finalOpts = shuffleArray(indexed);
      return {
        ...q,
        displayOptions: finalOpts.map((o) => o.text),
        displayCorrect: finalOpts.findIndex((o) => o.isCorrect),
      };
    });
    launchExam(rebuilt, Math.max(5, Math.ceil(rebuilt.length * 1.2)));
  }

  if (!profile) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center text-xl font-extrabold">
              {subject.icon}
            </span>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{subject.title}</h1>
              <p className="text-xs sm:text-sm text-slate-500">
                {subject.question_count} câu hỏi • Chế độ Làm thử dành cho Khách
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Trang chủ
          </Link>
        </div>

        <GuestTrialView subject={subject} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center text-xl font-extrabold">
            {subject.icon}
          </span>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{subject.title}</h1>
            <p className="text-xs sm:text-sm text-slate-500">
              {questions.length} câu hỏi • {materials.length} tài liệu ôn tập
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setTab('exam')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border cursor-pointer ${
              tab === 'exam'
                ? 'bg-red-700 text-white border-red-700'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Phòng thi
          </button>
          <button
            onClick={() => setTab('bank')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border cursor-pointer ${
              tab === 'bank'
                ? 'bg-red-700 text-white border-red-700'
                : 'bg-white text-slate-700 border-slate-200'
            }`}
          >
            <Library className="w-4 h-4" />
            Ngân hàng & Tài liệu
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            Môn khác
          </Link>
        </div>
      </div>

      {tab === 'bank' ? (
        <BankAndMaterialsView questions={questions} materials={materials} chapters={allChapters} />
      ) : view === 'setup' ? (
        <ExamSetupPanel
          subject={subject}
          mode={selectedMode}
          setMode={setSelectedMode}
          count={count}
          setCount={setCount}
          minutes={minutes}
          setMinutes={setMinutes}
          orderMode={orderMode}
          setOrderMode={setOrderMode}
          preset={preset}
          setPreset={setPreset}
          customRatios={customRatios}
          setCustomRatios={setCustomRatios}
          shuffleOptions={shuffleOptions}
          setShuffleOptions={setShuffleOptions}
          selectedChapters={selectedChapters}
          toggleChapter={(ch) =>
            setSelectedChapters((prev) =>
              prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
            )
          }
          toggleAllChapters={() =>
            setSelectedChapters((prev) => (prev.length === allChapters.length ? [] : allChapters))
          }
          onStartQuick={handleStartQuick}
          onStartCustom={handleStartCustom}
        />
      ) : view === 'running' ? (
        <ExamRunner
          examQuestions={examQuestions}
          userAnswers={userAnswers}
          flaggedSet={flaggedSet}
          currentIdx={currentIdx}
          setCurrentIdx={setCurrentIdx}
          secondsRemaining={secondsRemaining}
          isSubmitted={isSubmitted}
          selectedMode={selectedMode}
          onSelectOption={handleSelectOption}
          onClearChoice={handleClearChoice}
          onToggleFlag={handleToggleFlag}
          onConfirmSubmit={handleConfirmSubmit}
          onBackToResult={handleBackToResult}
        />
      ) : (
        gradeResult && (
          <ResultDashboard
            result={gradeResult}
            onReviewAll={() => {
              setCurrentIdx(0);
              setView('running');
            }}
            onReviewWrong={() => {
              const firstWrong = examQuestions.findIndex(
                (q, idx) => userAnswers[idx] !== q.displayCorrect
              );
              setCurrentIdx(firstWrong !== -1 ? firstWrong : 0);
              setView('running');
            }}
            onRetryWrong={handleRetryWrong}
            onNewExam={() => setView('setup')}
          />
        )
      )}
    </div>
  );
}
