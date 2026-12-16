'use client';

import { useCallback, useEffect, useState } from 'react';
import { FileUp, Plus, Trash2, CheckCircle2 } from 'lucide-react';
import { parseDocxBuffer, type ParsedDocxQuestion } from '@/lib/docxParser';
import { createClient } from '@/lib/supabase/client';
import type { Difficulty, Question, SubjectCatalogItem } from '@/types/quiz';

interface Props {
  subjects: SubjectCatalogItem[];
  onRefreshCatalog: () => Promise<void>;
}

export function AdminQuestionsTab({ subjects, onRefreshCatalog }: Props) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? '');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Single question form
  const [chapter, setChapter] = useState('Chương 1');
  const [questionText, setQuestionText] = useState('');
  const [opts, setOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [correct, setCorrect] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');

  // DOCX preview queue
  const [docxPreview, setDocxPreview] = useState<ParsedDocxQuestion[]>([]);

  const loadQuestions = useCallback(async (sid: string) => {
    if (!sid) return;
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase
      .from('questions')
      .select('*')
      .eq('subject_id', sid)
      .order('created_at', { ascending: false })
      .limit(200);
    setQuestions((data as Question[] | null) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!subjectId && subjects[0]) setSubjectId(subjects[0].id);
  }, [subjectId, subjects]);

  useEffect(() => {
    if (subjectId) void loadQuestions(subjectId);
  }, [subjectId, loadQuestions]);

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectId) return;
    setStatusMsg('');
    const supabase = createClient();
    const { error } = await supabase.from('questions').insert({
      subject_id: subjectId,
      chapter: chapter.trim() || 'Chung',
      section: 'Nhập thủ công',
      question: questionText.trim(),
      options: opts.map((o) => o.trim()),
      correct,
      difficulty,
    });
    if (error) {
      setStatusMsg(`Lỗi: ${error.message}`);
      return;
    }
    setQuestionText('');
    setOpts(['', '', '', '']);
    setStatusMsg('✅ Đã thêm câu hỏi mới!');
    await Promise.all([loadQuestions(subjectId), onRefreshCatalog()]);
  }

  async function handleDocxUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg('');
    try {
      const buf = await file.arrayBuffer();
      const parsed = await parseDocxBuffer(buf, chapter || 'Import từ DOCX');
      setDocxPreview(parsed);
      setStatusMsg(`📄 Đã đọc được ${parsed.length} câu hỏi từ "${file.name}". Kiểm tra trước khi lưu.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Không đọc được file DOCX.');
    }
  }

  async function commitDocxImport() {
    if (!subjectId || docxPreview.length === 0) return;
    setLoading(true);
    const supabase = createClient();
    const rows = docxPreview.map((q) => ({
      subject_id: subjectId,
      chapter: q.chapter,
      section: q.section,
      question: q.question,
      options: q.options,
      correct: q.correct,
      difficulty: q.difficulty,
    }));
    const { error } = await supabase.from('questions').insert(rows);
    setLoading(false);
    if (error) {
      setStatusMsg(`Lỗi import: ${error.message}`);
      return;
    }
    setStatusMsg(`✅ Đã import thành công ${rows.length} câu hỏi!`);
    setDocxPreview([]);
    await Promise.all([loadQuestions(subjectId), onRefreshCatalog()]);
  }

  async function deleteQuestion(id: string) {
    const supabase = createClient();
    await supabase.from('questions').delete().eq('id', id);
    await Promise.all([loadQuestions(subjectId), onRefreshCatalog()]);
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="text-sm font-bold text-slate-700">Chọn môn học:</label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.icon} {s.title} ({s.question_count} câu)
              </option>
            ))}
          </select>
        </div>

        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold text-sm cursor-pointer">
          <FileUp className="w-4 h-4" />
          Import đề từ .DOCX (tô đỏ/in đậm)
          <input type="file" accept=".docx" onChange={handleDocxUpload} className="hidden" />
        </label>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800">
          {statusMsg}
        </div>
      )}

      {docxPreview.length > 0 && (
        <div className="rounded-2xl border-2 border-amber-400 bg-amber-50/50 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h4 className="font-bold text-slate-900">
              Xem trước câu hỏi từ DOCX ({docxPreview.length} câu)
            </h4>
            <div className="flex gap-2">
              <button
                onClick={commitDocxImport}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Lưu tất cả vào môn này
              </button>
              <button
                onClick={() => setDocxPreview([])}
                className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2">
            {docxPreview.slice(0, 30).map((item, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-white p-3 text-xs space-y-1">
                <div className="font-bold text-slate-900">
                  #{idx + 1} [{item.chapter}] ({item.confidence}): {item.question}
                </div>
                <div className="grid grid-cols-2 gap-1 text-slate-600">
                  {item.options.map((o, i) => (
                    <span key={i} className={i === item.correct ? 'text-emerald-700 font-bold' : ''}>
                      {['A', 'B', 'C', 'D'][i]}. {o}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-6">
        <form onSubmit={handleAddQuestion} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="font-bold text-slate-900">➕ Thêm câu hỏi lẻ</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Chương / Chuyên đề</label>
              <input
                required
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Độ khó</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Nội dung câu hỏi</label>
            <textarea
              required
              rows={2}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="space-y-2">
            {['A', 'B', 'C', 'D'].map((letter, idx) => (
              <div key={letter} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="correctOpt"
                  checked={correct === idx}
                  onChange={() => setCorrect(idx)}
                  className="accent-emerald-700"
                  title="Chọn đáp án đúng"
                />
                <input
                  required
                  value={opts[idx]}
                  onChange={(e) => {
                    const next = [...opts] as [string, string, string, string];
                    next[idx] = e.target.value;
                    setOpts(next);
                  }}
                  placeholder={`Đáp án ${letter}`}
                  className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm câu hỏi
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="font-bold text-slate-900">
            Câu hỏi trong môn ({questions.length}{questions.length === 200 ? '+' : ''})
          </h3>
          {loading ? (
            <p className="text-sm text-slate-500">Đang tải...</p>
          ) : (
            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 p-3 flex items-start justify-between gap-3 text-sm"
                >
                  <div>
                    <div className="text-xs text-slate-500 mb-0.5">
                      {q.chapter} • {q.difficulty}
                    </div>
                    <div className="font-semibold text-slate-900">{q.question}</div>
                    <div className="text-xs text-emerald-700 mt-1">
                      Đúng: {q.options[q.correct]}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteQuestion(q.id)}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-red-50 shrink-0 cursor-pointer"
                    title="Xóa câu hỏi"
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
