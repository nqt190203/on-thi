/**
 * Removes self-study timeline/date notes attached next to numbered event markers
 * such as `(1), (T7/1920)` or `(2) (18/6/1919)` or `(3), (ngay sau T12/1920)`
 * or trailing `(T12/1920)` without stripping legitimate dates inside normal question stems.
 */
export function stripStudyNotes(text: string): string {
  if (!text) return text;
  let cleaned = text.replace(/\u00a0/g, ' ');

  // Remove parenthetical date/timeline notes directly after numbered markers like (1), (2), (3), (4)
  cleaned = cleaned.replace(
    /(\(\d+\)[.,;:\s]*)\((?:[^)]*(?:T\d{1,2}\/\d{4}|\d{1,2}\/\d{1,2}\/\d{4}|ngay sau)[^)]*)\)/gi,
    '$1'
  );

  // Remove standalone study-note tags like (T7/1920), (T12/1920), (ngay sau T12/1920) anywhere
  cleaned = cleaned.replace(
    /\s*\((?:ngay sau\s+[^)]+|T\d{1,2}\/\d{4})\)/gi,
    ''
  );

  // Tidy punctuation spacing left after stripping inline notes
  cleaned = cleaned
    .replace(/\s+,/g, ',')
    .replace(/\(\d+\)\s*,\s*\./g, (m) => m.replace(',', ''))
    .replace(/,\s*\./g, '.')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return cleaned;
}
