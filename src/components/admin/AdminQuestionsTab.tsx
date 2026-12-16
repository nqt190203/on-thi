'use client';

import { useCallback, useEffect, useState } from 'react';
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
      setStatusMsg(`❌ Lỗi: ${error.message}`);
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
      setStatusMsg(err instanceof Error ? err.message : '❌ Không đọc được file DOCX.');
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
      setStatusMsg(`❌ Lỗi import: ${error.message}`);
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div
        className="card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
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
                {s.icon} {s.title} ({s.question_count} câu)
              </option>
            ))}
          </select>
        </div>

        <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
          📤 Import đề từ .DOCX (tô đỏ/in đậm)
          <input type="file" accept=".docx" onChange={handleDocxUpload} className="hidden" />
        </label>
      </div>

      {statusMsg && <div className="notice-banner notice-banner-warn">{statusMsg}</div>}

      {docxPreview.length > 0 && (
        <div className="card" style={{ borderColor: 'var(--accent)', background: 'var(--accent-light)' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              marginBottom: 14,
            }}
          >
            <div className="card-title" style={{ marginBottom: 0 }}>
              🔍 Xem trước câu hỏi từ DOCX ({docxPreview.length} câu)
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={commitDocxImport} disabled={loading} className="btn btn-success">
                ✅ Lưu tất cả vào môn này
              </button>
              <button onClick={() => setDocxPreview([])} className="btn btn-outline">
                Hủy
              </button>
            </div>
          </div>

          <div style={{ maxHeight: 280, overflowY: 'auto' }}>
            {docxPreview.slice(0, 30).map((item, idx) => (
              <div key={idx} className="bank-item">
                <div style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: 6 }}>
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
          <div className="card-title">➕ Thêm câu hỏi lẻ</div>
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {['A', 'B', 'C', 'D'].map((letter, idx) => (
                <div key={letter} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="radio"
                    name="correctOpt"
                    checked={correct === idx}
                    onChange={() => setCorrect(idx)}
                    style={{ accentColor: 'var(--success)' }}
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

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            ➕ Thêm câu hỏi
          </button>
        </form>

        <div className="card">
          <div className="card-title">
            📚 Câu hỏi gần đây ({questions.length}
            {questions.length === 100 ? '+' : ''})
          </div>
          {loading ? (
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Đang tải...</p>
          ) : (
            <div style={{ maxHeight: 500, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {questions.map((q) => (
                <div
                  key={q.id}
                  className="bank-item"
                  style={{ marginBottom: 0, display: 'flex', justifyContent: 'space-between', gap: 12 }}
                >
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                      {q.chapter} • {q.difficulty}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{q.question}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--success)', marginTop: 4, fontWeight: 600 }}>
                      ✅ {q.options[q.correct]}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteQuestion(q.id)}
                    className="btn btn-outline"
                    style={{ padding: '6px 10px', color: 'var(--danger)', height: 'fit-content' }}
                  >
                    🗑️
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
