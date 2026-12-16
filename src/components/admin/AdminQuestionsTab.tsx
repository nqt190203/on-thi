'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Eye, HelpCircle, Plus, Trash2, Upload } from 'lucide-react';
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

  const [chapter, setChapter] = useState('Chương 1');
  const [questionText, setQuestionText] = useState('');
  const [opts, setOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [correct, setCorrect] = useState(0);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');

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
      .limit(100);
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
    setStatusMsg('Đã thêm câu hỏi mới thành công.');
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
      setStatusMsg(`Đã đọc được ${parsed.length} câu hỏi từ "${file.name}". Kiểm tra trước khi lưu.`);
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
    setStatusMsg(`Đã import thành công ${rows.length} câu hỏi.`);
    setDocxPreview([]);
    await Promise.all([loadQuestions(subjectId), onRefreshCatalog()]);
  }

  async function deleteQuestion(id: string) {
    const supabase = createClient();
    await supabase.from('questions').delete().eq('id', id);
    await Promise.all([loadQuestions(subjectId), onRefreshCatalog()]);
  }

  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <label className="form-label" style={{ marginBottom: 0 }}>
            Chọn môn học:
          </label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="field-input"
            style={{ width: 'auto', minWidth: 260 }}
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.question_count} câu)
              </option>
            ))}
          </select>
        </div>

        <label className="btn btn-primary cursor-pointer">
          <Upload className="w-4 h-4" />
          <span>Import đề từ .DOCX (tô đỏ/in đậm)</span>
          <input type="file" accept=".docx" onChange={handleDocxUpload} className="hidden" />
        </label>
      </div>

      {statusMsg && <div className="notice-banner notice-banner-warn">{statusMsg}</div>}

      {docxPreview.length > 0 && (
        <div className="card border-amber-400 bg-amber-50/60">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="card-title" style={{ marginBottom: 0 }}>
              <Eye className="w-4 h-4 text-amber-700" />
              <span>Xem trước câu hỏi từ DOCX ({docxPreview.length} câu)</span>
            </div>
            <div className="flex gap-2">
              <button onClick={commitDocxImport} disabled={loading} className="btn btn-success">
                <CheckCircle2 className="w-4 h-4" />
                <span>Lưu tất cả vào môn này</span>
              </button>
              <button onClick={() => setDocxPreview([])} className="btn btn-outline">
                Hủy
              </button>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2">
            {docxPreview.slice(0, 30).map((item, idx) => (
              <div key={idx} className="bank-item">
                <div className="font-bold text-xs text-slate-900 mb-1.5">
                  #{idx + 1} [{item.chapter}] ({item.confidence}): {item.question}
                </div>
                <div className="bank-opts">
                  {item.options.map((o, i) => (
                    <div key={i} className={`bank-opt ${i === item.correct ? 'is-ans' : ''}`}>
                      <strong>{['A', 'B', 'C', 'D'][i]}.</strong> {o}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="config-grid">
        <form onSubmit={handleAddQuestion} className="card">
          <div className="card-title">
            <Plus className="w-4 h-4 text-red-600" />
            <span>Thêm câu hỏi lẻ</span>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Chương / Chuyên đề</label>
              <input
                required
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                className="field-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Độ khó</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="field-input"
              >
                <option value="easy">Dễ</option>
                <option value="medium">Trung bình</option>
                <option value="hard">Khó</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Nội dung câu hỏi</label>
            <textarea
              required
              rows={2}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              className="field-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Các đáp án (tích chọn đáp án đúng)</label>
            <div className="space-y-2">
              {['A', 'B', 'C', 'D'].map((letter, idx) => (
                <div key={letter} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correctOpt"
                    checked={correct === idx}
                    onChange={() => setCorrect(idx)}
                    className="accent-emerald-700"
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
                    className="field-input"
                  />
                </div>
              ))}
            </div>
          </div>

          <button type="submit" className="btn btn-primary w-full">
            <Plus className="w-4 h-4" />
            <span>Thêm câu hỏi</span>
          </button>
        </form>

        <div className="card">
          <div className="card-title">
            <HelpCircle className="w-4 h-4 text-red-600" />
            <span>
              Câu hỏi gần đây ({questions.length}
              {questions.length === 100 ? '+' : ''})
            </span>
          </div>
          {loading ? (
            <p className="text-sm text-slate-500">Đang tải...</p>
          ) : (
            <div className="max-h-[500px] overflow-y-auto space-y-2.5 pr-1">
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="bank-item flex items-start justify-between gap-3"
                  style={{ marginBottom: 0 }}
                >
                  <div>
                    <div className="text-xs text-slate-500 mb-1">
                      {q.chapter} • {q.difficulty}
                    </div>
                    <div className="font-semibold text-sm text-slate-900">{q.question}</div>
                    <div className="text-xs text-emerald-700 mt-1 font-semibold inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{q.options[q.correct]}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteQuestion(q.id)}
                    className="btn btn-outline text-red-600 shrink-0"
                    style={{ padding: '6px 10px' }}
                    title="Xóa câu hỏi"
                  >
                    <Trash2 className="w-4 h-4" />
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
