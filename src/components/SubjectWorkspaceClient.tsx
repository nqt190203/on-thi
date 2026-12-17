'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookMarked,
  BookOpen,
  FileText,
  GraduationCap,
  Layers,
  PlayCircle,
} from 'lucide-react';
import { buildExamQuestions, gradeExam, shuffleArray } from '@/lib/examEngine';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import type {
  ExamQuestion,
  GradeResult,
  MaterialItem,
  Profile,
  Question,
  QuizItem,
  SubjectCatalogItem,
} from '@/types/quiz';
import { BankAndMaterialsView } from './exam/BankAndMaterialsView';
import { ExamRunner } from './exam/ExamRunner';
import { ExamSetupPanel, type StartExamPayload } from './exam/ExamSetupPanel';
import { GuestTrialView } from './exam/GuestTrialView';
import { ResultDashboard } from './exam/ResultDashboard';

interface Props {
  subject: SubjectCatalogItem;
  quizzes: QuizItem[];
  questions: Question[];
  materials: MaterialItem[];
  profile: Profile | null;
  initialQuizSlug?: string | null;
}

const PASTEL_STYLES = [
  'bg-rose-50 text-rose-700 border border-rose-100',
  'bg-amber-50 text-amber-700 border border-amber-100',
  'bg-blue-50 text-blue-700 border border-blue-100',
  'bg-emerald-50 text-emerald-700 border border-emerald-100',
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function SubjectWorkspaceClient({
  subject,
  quizzes,
  questions,
  materials,
  profile,
  initialQuizSlug = null,
}: Props) {
  const [tab, setTab] = useState<'exam' | 'materials'>('exam');
  const [selectedQuizSlug, setSelectedQuizSlug] = useState<string | null>(initialQuizSlug);
  const [view, setView] = useState<'setup' | 'running' | 'result'>('setup');
  const [selectedMode, setSelectedMode] = useState<'exam' | 'practice' | 'custom'>('exam');

  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<Array<number | null>>([]);
  const [flaggedSet, setFlaggedSet] = useState<Set<number>>(new Set());
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsRemaining, setSecondsRemaining] = useState(3600);
  const [totalSecondsAllocated, setTotalSecondsAllocated] = useState(3600);
  const [hasTimeLimit, setHasTimeLimit] = useState(true);
  const examStartedAtRef = useRef<number>(Date.now());
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [gradeResult, setGradeResult] = useState<GradeResult | null>(null);

  const [pendingStart, setPendingStart] = useState<{
    payload: StartExamPayload;
    built: ExamQuestion[];
  } | null>(null);
  const [pendingExitTarget, setPendingExitTarget] = useState<
    'setup' | 'quiz-list' | 'materials' | null
  >(null);

  const [guestTrialActive, setGuestTrialActive] = useState(false);
  const [guestResetSignal, setGuestResetSignal] = useState(0);
  const [confirmGuestExitOpen, setConfirmGuestExitOpen] = useState(false);

  const activeQuiz = useMemo(() => {
    if (!selectedQuizSlug) return null;
    return quizzes.find((qz) => qz.slug === selectedQuizSlug) ?? null;
  }, [quizzes, selectedQuizSlug]);

  const activeQuizQuestions = useMemo(() => {
    if (!activeQuiz) return [];
    const isSynthetic =
      activeQuiz.id.startsWith('legacy-default-') || activeQuiz.id.startsWith('00000000-');
    if (isSynthetic) return questions;
    const matched = questions.filter((q) => q.quiz_id === activeQuiz.id);
    if (matched.length === 0 && quizzes.length === 1 && questions.every((q) => !q.quiz_id)) {
      return questions;
    }
    return matched;
  }, [activeQuiz, questions, quizzes.length]);

  const latestStateRef = useRef({
    examQuestions,
    userAnswers,
    secondsRemaining,
    totalSecondsAllocated,
    hasTimeLimit,
    selectedMode,
    activeQuiz,
  });
  latestStateRef.current = {
    examQuestions,
    userAnswers,
    secondsRemaining,
    totalSecondsAllocated,
    hasTimeLimit,
    selectedMode,
    activeQuiz,
  };

  function selectQuiz(slug: string | null) {
    setSelectedQuizSlug(slug);
    setView('setup');
    setTab('exam');
    if (typeof window !== 'undefined') {
      const targetUrl = slug
        ? `/subjects/${subject.slug}?quiz=${encodeURIComponent(slug)}`
        : `/subjects/${subject.slug}`;
      window.history.replaceState(null, '', targetUrl);
    }
  }

  const submitExam = useCallback(async () => {
    const snap = latestStateRef.current;
    setIsSubmitted(true);
    const elapsedOverride = snap.hasTimeLimit
      ? undefined
      : Math.max(0, Math.round((Date.now() - examStartedAtRef.current) / 1000));
    const res = gradeExam(
      snap.examQuestions,
      snap.userAnswers,
      snap.totalSecondsAllocated,
      snap.secondsRemaining,
      elapsedOverride
    );
    setGradeResult(res);
    setView('result');

    if (profile && isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        const quizId = snap.activeQuiz?.id;
        const isRealUuid =
          typeof quizId === 'string' && UUID_REGEX.test(quizId) && !quizId.startsWith('00000000-');

        const basePayload = {
          user_id: profile.id,
          subject_id: subject.id,
          mode: snap.selectedMode,
          total_questions: res.total,
          correct_count: res.correctCount,
          score_10: Number(res.score10),
          duration_seconds: res.usedMin * 60 + res.usedSec,
        };

        const { error } = isRealUuid
          ? await supabase.from('exam_attempts').insert({ ...basePayload, quiz_id: quizId })
          : await supabase.from('exam_attempts').insert(basePayload);

        if (error && isRealUuid) {
          await supabase.from('exam_attempts').insert(basePayload);
        }
      } catch {
        // Keep grading responsive even if attempt log insert fails
      }
    }
  }, [profile, subject.id]);

  useEffect(() => {
    if (view !== 'running' || isSubmitted || !hasTimeLimit) return;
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
  }, [view, isSubmitted, hasTimeLimit, submitExam]);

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
    const timed = mins > 0;
    setHasTimeLimit(timed);
    examStartedAtRef.current = Date.now();
    const totalSec = timed ? mins * 60 : 0;
    setTotalSecondsAllocated(totalSec);
    setSecondsRemaining(totalSec);
    setView('running');
  }

  function executeExit(target: 'setup' | 'quiz-list' | 'materials') {
    setPendingExitTarget(null);
    setExamQuestions([]);
    setUserAnswers([]);
    setFlaggedSet(new Set());
    setCurrentIdx(0);
    setIsSubmitted(false);
    setGradeResult(null);

    if (target === 'setup') {
      setView('setup');
    } else if (target === 'quiz-list') {
      selectQuiz(null);
    } else {
      setTab('materials');
      setView('setup');
    }
  }

  function requestLeaveExam(target: 'setup' | 'quiz-list' | 'materials') {
    if (view === 'running' && !isSubmitted) {
      setPendingExitTarget(target);
      return;
    }
    executeExit(target);
  }

  function handleStartFromCard(payload: StartExamPayload) {
    const built = buildExamQuestions(activeQuizQuestions, {
      selectedChapters: payload.selectedChapters,
      requestedCount: payload.requestedCount,
      orderMode: payload.orderMode,
      preset: payload.preset,
      shuffleOptions: payload.shuffleOptions,
    });
    if (built.length === 0) {
      alert('Không có câu hỏi nào phù hợp với bộ lọc đã chọn!');
      return;
    }
    setPendingStart({ payload, built });
  }

  function confirmAndLaunchExam() {
    if (!pendingStart) return;
    setSelectedMode(pendingStart.payload.mode);
    const { built, payload } = pendingStart;
    setPendingStart(null);
    launchExam(built, payload.minutes);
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
    launchExam(rebuilt, 0);
  }

  const isInsideQuizSession = Boolean(
    activeQuiz && (view === 'running' || view === 'result' || guestTrialActive)
  );
  const answeredInExamCount = userAnswers.filter((a) => a !== null).length;

  const modeLabelMap: Record<'exam' | 'practice' | 'custom', string> = {
    exam: 'Thi thử Tiêu chuẩn',
    practice: 'Ôn tập nhanh (Tức thì)',
    custom: 'Tùy chỉnh bộ đề thi',
  };

  const headerBar = (
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-100 text-[#b91c1c] flex items-center justify-center shrink-0">
          <GraduationCap className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">{subject.title}</h2>
          <p className="text-xs sm:text-sm text-slate-500">
            {profile
              ? `${quizzes.length} bài trắc nghiệm • ${materials.length} tài liệu ôn tập`
              : `${quizzes.length} bài trắc nghiệm • Chế độ Làm thử dành cho Khách`}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {profile && (
          <>
            <button
              onClick={() => {
                if (view === 'running' && !isSubmitted) {
                  requestLeaveExam('quiz-list');
                } else {
                  setTab('exam');
                  setView('setup');
                }
              }}
              className={`btn ${tab === 'exam' ? 'btn-primary' : 'btn-outline'}`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Bài trắc nghiệm ({quizzes.length})</span>
            </button>
            <button
              onClick={() => {
                if (view === 'running' && !isSubmitted) {
                  requestLeaveExam('materials');
                } else {
                  setTab('materials');
                }
              }}
              className={`btn ${tab === 'materials' ? 'btn-primary' : 'btn-outline'}`}
            >
              <FileText className="w-4 h-4" />
              <span>Tài liệu ôn tập ({materials.length})</span>
            </button>
          </>
        )}
        {isInsideQuizSession ? (
          <button
            type="button"
            onClick={() => {
              if (!profile && guestTrialActive) {
                setConfirmGuestExitOpen(true);
              } else {
                requestLeaveExam('setup');
              }
            }}
            className="btn btn-outline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </button>
        ) : (
          <Link href="/" className="btn btn-outline">
            <ArrowLeft className="w-4 h-4" />
            <span>Môn khác</span>
          </Link>
        )}
      </div>
    </div>
  );

  // Level 2: Quiz Selection View when no quiz is selected yet
  const quizListView = (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-extrabold text-slate-900 text-base sm:text-lg">
            <Layers className="w-5 h-5 text-[#b91c1c]" />
            <span>Chọn bài trắc nghiệm — {subject.title}</span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Một môn học có thể gồm nhiều bộ đề từ các nguồn câu hỏi khác nhau. Hãy chọn một bài trắc nghiệm bên dưới để vào phòng thi.
          </p>
        </div>
      </div>

      {quizzes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3">
          <div className="text-slate-600 font-semibold">
            Môn học này hiện chưa có bài trắc nghiệm nào được mở.
          </div>
          <p className="text-xs text-slate-500">
            Quản trị viên có thể tạo bài trắc nghiệm và import câu hỏi tại trang Quản trị.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {quizzes.map((qz, idx) => {
            const pastelCls = PASTEL_STYLES[idx % PASTEL_STYLES.length];
            return (
              <div
                key={qz.id}
                className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${pastelCls}`}>
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {!qz.is_published && <span className="badge badge-gray">Đang ẩn</span>}
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {qz.question_count} câu hỏi
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                      {qz.title}
                    </h3>
                    <p className="text-sm text-slate-500 mt-1 line-clamp-2">
                      {qz.description || 'Bộ câu hỏi trắc nghiệm chuẩn hóa theo chương mục.'}
                    </p>
                  </div>

                  {qz.source_note && (
                    <div className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-1 text-xs text-slate-600">
                      <span className="font-semibold text-slate-700">Nguồn:</span>
                      <span>{qz.source_note}</span>
                    </div>
                  )}
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <BookMarked className="w-3.5 h-3.5" />
                    {qz.chapters.length} chuyên đề
                  </span>

                  <button
                    type="button"
                    onClick={() => selectQuiz(qz.slug)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-[#b91c1c] hover:text-white hover:border-[#b91c1c] text-[#991b1b] text-xs sm:text-sm font-semibold transition cursor-pointer"
                  >
                    <span>{profile ? 'Vào bài thi' : 'Làm thử'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // Selected Quiz Context Banner (only in setup view)
  const activeQuizBanner = activeQuiz && (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm px-5 py-4 mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-[#b91c1c]">
            Bài trắc nghiệm đang chọn
          </span>
          {activeQuiz.source_note && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
              Nguồn: {activeQuiz.source_note}
            </span>
          )}
        </div>
        <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
          {activeQuiz.title}{' '}
          <span className="text-sm font-semibold text-slate-500">({activeQuiz.question_count} câu)</span>
        </h3>
      </div>

      <button
        type="button"
        onClick={() => selectQuiz(null)}
        className="btn btn-outline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Chọn bài trắc nghiệm khác</span>
      </button>
    </div>
  );

  if (!profile) {
    return (
      <div>
        {headerBar}
        {!activeQuiz ? (
          quizListView
        ) : (
          <div>
            {!guestTrialActive && activeQuizBanner}
            <GuestTrialView
              subject={subject}
              quiz={activeQuiz}
              resetSignal={guestResetSignal}
              onActiveStateChange={setGuestTrialActive}
            />
          </div>
        )}

        <ConfirmModal
          open={confirmGuestExitOpen}
          title="Xác nhận thoát bài làm thử?"
          description="Bạn đang trong quá trình làm thử. Nếu thoát ngay bây giờ, dữ liệu bài đang làm sẽ không được lưu lại."
          icon={<AlertTriangle className="w-5 h-5" />}
          iconToneClass="bg-amber-50 border border-amber-100 text-amber-700"
          cancelLabel="Tiếp tục làm bài"
          confirmLabel="Xác nhận thoát"
          onCancel={() => setConfirmGuestExitOpen(false)}
          onConfirm={() => {
            setConfirmGuestExitOpen(false);
            setGuestResetSignal((c) => c + 1);
            setGuestTrialActive(false);
          }}
        />
      </div>
    );
  }

  return (
    <div>
      {headerBar}
      {tab === 'materials' ? (
        <BankAndMaterialsView materials={materials} />
      ) : !activeQuiz ? (
        quizListView
      ) : view === 'setup' ? (
        <div>
          {activeQuizBanner}
          <ExamSetupPanel quiz={activeQuiz} onStartExam={handleStartFromCard} />
        </div>
      ) : view === 'running' ? (
        <ExamRunner
          examQuestions={examQuestions}
          userAnswers={userAnswers}
          flaggedSet={flaggedSet}
          currentIdx={currentIdx}
          setCurrentIdx={setCurrentIdx}
          secondsRemaining={secondsRemaining}
          hasTimeLimit={hasTimeLimit}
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

      {/* Pop-up Xác nhận sẵn sàng bắt đầu bài thi */}
      <ConfirmModal
        open={Boolean(pendingStart)}
        title="Xác nhận sẵn sàng làm bài"
        description={
          pendingStart && pendingStart.payload.minutes > 0
            ? 'Bạn đã sẵn sàng bước vào phòng thi chưa? Bộ đếm thời gian sẽ bắt đầu ngay khi bạn xác nhận.'
            : 'Bạn đã sẵn sàng bắt đầu làm bài luyện tập chưa?'
        }
        icon={<PlayCircle className="w-5 h-5" />}
        cancelLabel="Xem lại cấu hình"
        confirmLabel="Sẵn sàng, Bắt đầu ngay!"
        onCancel={() => setPendingStart(null)}
        onConfirm={confirmAndLaunchExam}
      >
        {pendingStart && activeQuiz && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs sm:text-sm text-slate-700 space-y-1.5">
            <div>
              <strong>Bài trắc nghiệm:</strong> {activeQuiz.title}
            </div>
            <div>
              <strong>Hình thức:</strong> {modeLabelMap[pendingStart.payload.mode]}
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1">
              <span>
                <strong>Số câu:</strong> {pendingStart.built.length} câu hỏi
              </span>
              {pendingStart.payload.minutes > 0 && (
                <span>
                  <strong>Thời gian:</strong> {pendingStart.payload.minutes} phút
                </span>
              )}
            </div>
          </div>
        )}
      </ConfirmModal>

      {/* Pop-up Xác nhận thoát bài thi đang làm */}
      <ConfirmModal
        open={Boolean(pendingExitTarget)}
        title="Xác nhận thoát bài thi?"
        description={
          <>
            Bạn đã làm <strong>{answeredInExamCount}/{examQuestions.length}</strong> câu. Nếu thoát ngay bây giờ,{' '}
            <strong>dữ liệu bài thi hiện tại sẽ không được lưu</strong> và bạn sẽ quay về màn chọn hình thức đề thi.
          </>
        }
        icon={<AlertTriangle className="w-5 h-5" />}
        iconToneClass="bg-amber-50 border border-amber-100 text-amber-700"
        cancelLabel="Tiếp tục làm bài"
        confirmLabel="Thoát không lưu"
        onCancel={() => setPendingExitTarget(null)}
        onConfirm={() => {
          if (pendingExitTarget) executeExit(pendingExitTarget);
        }}
      />
    </div>
  );
}
