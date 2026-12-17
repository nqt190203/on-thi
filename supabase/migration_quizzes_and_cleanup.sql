-- ============================================================
-- MIGRATION AN TOÀN CHO DATABASE ĐANG CHẠY:
-- 1. Tạo bảng quizzes (Bài trắc nghiệm thuộc Môn thi) & RLS
-- 2. Gắn quiz_id cho questions & exam_attempts, tự động gom dữ liệu cũ vào 1 bài mặc định
-- 3. Làm sạch chú thích mốc thời gian tự note ở câu 72
-- 4. Cập nhật RPCs get_subject_catalog, get_subject_quizzes, get_trial_questions, grade_trial_submission
-- ============================================================

-- 1. Bảng quizzes
create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  slug text not null,
  title text not null,
  description text not null default '',
  source_note text not null default '',
  is_published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subject_id, slug)
);

create index if not exists idx_quizzes_subject_id on public.quizzes(subject_id);
alter table public.quizzes enable row level security;

drop policy if exists "quizzes_select_published_or_admin" on public.quizzes;
create policy "quizzes_select_published_or_admin"
  on public.quizzes for select
  using (
    public.is_admin()
    or (
      is_published = true
      and exists (
        select 1 from public.subjects s
        where s.id = subject_id and s.is_published = true
      )
    )
  );

drop policy if exists "quizzes_admin_insert" on public.quizzes;
create policy "quizzes_admin_insert"
  on public.quizzes for insert
  with check (public.is_admin());

drop policy if exists "quizzes_admin_update" on public.quizzes;
create policy "quizzes_admin_update"
  on public.quizzes for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "quizzes_admin_delete" on public.quizzes;
create policy "quizzes_admin_delete"
  on public.quizzes for delete
  using (public.is_admin());

-- 2. Thêm cột quiz_id vào questions & exam_attempts
alter table public.questions
  add column if not exists quiz_id uuid references public.quizzes(id) on delete cascade;

create index if not exists idx_questions_quiz_id on public.questions(quiz_id);

alter table public.exam_attempts
  add column if not exists quiz_id uuid references public.quizzes(id) on delete set null;

-- 3. Tự động tạo bài trắc nghiệm mặc định cho mỗi môn hiện có & gán câu hỏi cũ vào
do $$
declare
  rec record;
  v_quiz_id uuid;
begin
  for rec in select id, slug, title from public.subjects loop
    select qz.id into v_quiz_id
    from public.quizzes qz
    where qz.subject_id = rec.id
    order by qz.created_at asc
    limit 1;

    if v_quiz_id is null then
      insert into public.quizzes (subject_id, slug, title, description, source_note, is_published)
      values (
        rec.id,
        'bo-de-chuan',
        case
          when rec.slug = 'lich-su-dang' then 'Bộ đề Tổng hợp Lịch sử Đảng (325 câu)'
          else 'Bộ đề tổng hợp - ' || rec.title
        end,
        'Bộ câu hỏi chuẩn hóa được sắp xếp theo chương mục và 3 cấp độ khó.',
        'Giáo trình chuẩn',
        true
      )
      returning id into v_quiz_id;
    end if;

    update public.questions
    set quiz_id = v_quiz_id
    where subject_id = rec.id and quiz_id is null;
  end loop;
end $$;

-- 4. Làm sạch chú thích mốc thời gian tự note ở câu sắp xếp sự kiện
update public.questions
set question = 'Hãy sắp xếp các sự kiện sau theo thứ tự xuất hiện: Nguyễn Ái Quốc đọc bản Sơ thảo lần thứ nhất những luận cương về vấn đề dân tộc và vấn đề thuộc địa của V.I. Lênin (1), gửi tới Hội nghị Vécxây bản Yêu sách của nhân dân An Nam (2), thành lập Phân bộ Pháp của Quốc tế Cộng sản - tức là Đảng Cộng sản Pháp (3), bỏ phiếu tán thành Quốc tế III (4).'
where question like '%(T7/1920)%Hội nghị Vécxây%';

-- 5. Cập nhật RPCs
drop function if exists public.get_subject_catalog();
create or replace function public.get_subject_catalog()
returns table (
  id uuid,
  slug text,
  title text,
  description text,
  icon text,
  is_published boolean,
  question_count bigint,
  quiz_count bigint,
  material_count bigint,
  chapters jsonb
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.id,
    s.slug,
    s.title,
    s.description,
    s.icon,
    s.is_published,
    coalesce(q_agg.total, 0) as question_count,
    coalesce(qz_agg.total, 0) as quiz_count,
    coalesce(m_agg.total, 0) as material_count,
    coalesce(q_agg.chapters, '[]'::jsonb) as chapters
  from public.subjects s
  left join lateral (
    select
      count(*) as total,
      coalesce(
        (
          select jsonb_agg(jsonb_build_object('chapter', c.chapter, 'count', c.cnt) order by c.chapter)
          from (
            select q2.chapter, count(*) as cnt
            from public.questions q2
            where q2.subject_id = s.id
            group by q2.chapter
          ) c
        ),
        '[]'::jsonb
      ) as chapters
    from public.questions q
    where q.subject_id = s.id
  ) q_agg on true
  left join lateral (
    select count(*) as total
    from public.quizzes qz
    where qz.subject_id = s.id and (qz.is_published = true or public.is_admin())
  ) qz_agg on true
  left join lateral (
    select count(*) as total
    from public.materials m
    where m.subject_id = s.id
  ) m_agg on true
  where s.is_published = true or public.is_admin()
  order by s.created_at asc;
$$;

grant execute on function public.get_subject_catalog() to anon, authenticated;

drop function if exists public.get_subject_quizzes(text);
create or replace function public.get_subject_quizzes(p_slug text)
returns table (
  id uuid,
  subject_id uuid,
  slug text,
  title text,
  description text,
  source_note text,
  is_published boolean,
  question_count bigint,
  chapters jsonb
)
language sql
stable
security definer
set search_path = public
as $$
  select
    qz.id,
    qz.subject_id,
    qz.slug,
    qz.title,
    qz.description,
    qz.source_note,
    qz.is_published,
    coalesce(q_agg.total, 0) as question_count,
    coalesce(q_agg.chapters, '[]'::jsonb) as chapters
  from public.quizzes qz
  join public.subjects s on s.id = qz.subject_id
  left join lateral (
    select
      count(*) as total,
      coalesce(
        (
          select jsonb_agg(jsonb_build_object('chapter', c.chapter, 'count', c.cnt) order by c.chapter)
          from (
            select q2.chapter, count(*) as cnt
            from public.questions q2
            where q2.quiz_id = qz.id
            group by q2.chapter
          ) c
        ),
        '[]'::jsonb
      ) as chapters
    from public.questions q
    where q.quiz_id = qz.id
  ) q_agg on true
  where s.slug = p_slug
    and (s.is_published = true or public.is_admin())
    and (qz.is_published = true or public.is_admin())
  order by qz.created_at asc;
$$;

grant execute on function public.get_subject_quizzes(text) to anon, authenticated;

drop function if exists public.get_trial_questions(text, int);
drop function if exists public.get_trial_questions(text, int, uuid);
create or replace function public.get_trial_questions(
  p_slug text,
  p_limit int default 10,
  p_quiz_id uuid default null
)
returns table (
  id uuid,
  chapter text,
  section text,
  question text,
  options jsonb,
  difficulty text
)
language sql
stable
security definer
set search_path = public
as $$
  select q.id, q.chapter, q.section, q.question, q.options, q.difficulty
  from public.questions q
  join public.subjects s on s.id = q.subject_id
  where s.slug = p_slug
    and (s.is_published = true or public.is_admin())
    and (p_quiz_id is null or q.quiz_id = p_quiz_id)
  order by random()
  limit least(greatest(coalesce(p_limit, 10), 5), 10);
$$;

grant execute on function public.get_trial_questions(text, int, uuid) to anon, authenticated;

drop function if exists public.grade_trial_submission(text, jsonb);
drop function if exists public.grade_trial_submission(text, jsonb, uuid);
create or replace function public.grade_trial_submission(
  p_slug text,
  p_answers jsonb,
  p_quiz_id uuid default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_subject_id uuid;
  v_total int := 0;
  v_correct int := 0;
  v_score numeric(4,2) := 0;
  v_percent int := 0;
begin
  select s.id into v_subject_id
  from public.subjects s
  where s.slug = p_slug and (s.is_published = true or public.is_admin())
  limit 1;

  if v_subject_id is null then
    raise exception 'Subject not found';
  end if;

  if p_answers is null or jsonb_typeof(p_answers) <> 'array' then
    return jsonb_build_object('total', 0, 'correctCount', 0, 'score10', '0.00', 'percent', 0);
  end if;

  with submitted as (
    select
      (elem ->> 'id')::uuid as qid,
      case
        when elem ? 'selected' and (elem ->> 'selected') is not null
        then (elem ->> 'selected')::int
        else null
      end as selected
    from jsonb_array_elements(p_answers) with ordinality as t(elem, ord)
    where ord <= 10
  )
  select
    count(*)::int,
    count(*) filter (where q.correct = sub.selected)::int
  into v_total, v_correct
  from submitted sub
  join public.questions q
    on q.id = sub.qid
   and q.subject_id = v_subject_id
   and (p_quiz_id is null or q.quiz_id = p_quiz_id);

  if v_total > 0 then
    v_score := round((v_correct::numeric / v_total::numeric) * 10, 2);
    v_percent := round((v_correct::numeric / v_total::numeric) * 100)::int;
  end if;

  return jsonb_build_object(
    'total', v_total,
    'correctCount', v_correct,
    'score10', to_char(v_score, 'FM90.00'),
    'percent', v_percent
  );
end;
$$;

grant execute on function public.grade_trial_submission(text, jsonb, uuid) to anon, authenticated;
