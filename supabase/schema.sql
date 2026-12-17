-- ============================================================
-- Schema & RLS cho Product Web Ôn Thi Trắc Nghiệm Đa Môn (2 Cấp: Môn -> Bài trắc nghiệm)
-- Chạy file này khi khởi tạo mới hoàn toàn trên Supabase SQL Editor
-- ============================================================

create extension if not exists pgcrypto;

-- 1. PROFILES (người dùng & phân quyền)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active = true
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_active = true
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, is_active)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, 'User'), '@', 1)),
    'user',
    true
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

drop policy if exists "profiles_select_self_or_admin" on public.profiles;
create policy "profiles_select_self_or_admin"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_admin_only" on public.profiles;
create policy "profiles_update_admin_only"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- 2. SUBJECTS (các môn thi)
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null default '',
  icon text not null default '★',
  is_published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subjects enable row level security;

drop policy if exists "subjects_select_published_or_admin" on public.subjects;
create policy "subjects_select_published_or_admin"
  on public.subjects for select
  using (is_published = true or public.is_admin());

drop policy if exists "subjects_admin_insert" on public.subjects;
create policy "subjects_admin_insert"
  on public.subjects for insert
  with check (public.is_admin());

drop policy if exists "subjects_admin_update" on public.subjects;
create policy "subjects_admin_update"
  on public.subjects for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "subjects_admin_delete" on public.subjects;
create policy "subjects_admin_delete"
  on public.subjects for delete
  using (public.is_admin());

-- 3. QUIZZES (các bài trắc nghiệm / bộ đề thuộc mỗi môn)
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

-- 4. QUESTIONS (ngân hàng câu hỏi gắn với môn và bài trắc nghiệm)
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  quiz_id uuid references public.quizzes(id) on delete cascade,
  chapter text not null,
  section text not null default '',
  question text not null,
  options jsonb not null,
  correct smallint not null check (correct >= 0 and correct <= 3),
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  created_at timestamptz not null default now()
);

create index if not exists idx_questions_subject_id on public.questions(subject_id);
create index if not exists idx_questions_quiz_id on public.questions(quiz_id);
alter table public.questions enable row level security;

drop policy if exists "questions_select_active_user_or_admin" on public.questions;
create policy "questions_select_active_user_or_admin"
  on public.questions for select
  using (
    public.is_admin()
    or (
      public.is_active_user()
      and exists (
        select 1 from public.subjects s
        where s.id = subject_id and s.is_published = true
      )
    )
  );

drop policy if exists "questions_admin_insert" on public.questions;
create policy "questions_admin_insert"
  on public.questions for insert
  with check (public.is_admin());

drop policy if exists "questions_admin_update" on public.questions;
create policy "questions_admin_update"
  on public.questions for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "questions_admin_delete" on public.questions;
create policy "questions_admin_delete"
  on public.questions for delete
  using (public.is_admin());

-- 5. MATERIALS (tài liệu ôn tập theo môn)
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  title text not null,
  description text not null default '',
  file_url text not null,
  file_type text not null default 'link',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_materials_subject_id on public.materials(subject_id);
alter table public.materials enable row level security;

drop policy if exists "materials_select_active_user_or_admin" on public.materials;
create policy "materials_select_active_user_or_admin"
  on public.materials for select
  using (
    public.is_admin()
    or (
      public.is_active_user()
      and exists (
        select 1 from public.subjects s
        where s.id = subject_id and s.is_published = true
      )
    )
  );

drop policy if exists "materials_admin_insert" on public.materials;
create policy "materials_admin_insert"
  on public.materials for insert
  with check (public.is_admin());

drop policy if exists "materials_admin_update" on public.materials;
create policy "materials_admin_update"
  on public.materials for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "materials_admin_delete" on public.materials;
create policy "materials_admin_delete"
  on public.materials for delete
  using (public.is_admin());

-- 6. EXAM_ATTEMPTS (lịch sử làm bài cá nhân)
create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  quiz_id uuid references public.quizzes(id) on delete set null,
  mode text not null,
  total_questions int not null,
  correct_count int not null,
  score_10 numeric(4,2) not null,
  duration_seconds int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_attempts_user_id on public.exam_attempts(user_id);
alter table public.exam_attempts enable row level security;

drop policy if exists "attempts_select_own_or_admin" on public.exam_attempts;
create policy "attempts_select_own_or_admin"
  on public.exam_attempts for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "attempts_insert_own" on public.exam_attempts;
create policy "attempts_insert_own"
  on public.exam_attempts for insert
  with check (auth.uid() = user_id and public.is_active_user());

-- 7. PUBLIC RPCs CHO TRANG CHỦ, DANH SÁCH BÀI TRẮC NGHIỆM & LÀM THỬ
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

-- 8. STORAGE BUCKET TÀI LIỆU THI
insert into storage.buckets (id, name, public)
values ('study-materials', 'study-materials', false)
on conflict (id) do nothing;

drop policy if exists "study_materials_select_active_user" on storage.objects;
create policy "study_materials_select_active_user"
  on storage.objects for select
  using (bucket_id = 'study-materials' and public.is_active_user());

drop policy if exists "study_materials_admin_insert" on storage.objects;
create policy "study_materials_admin_insert"
  on storage.objects for insert
  with check (bucket_id = 'study-materials' and public.is_admin());

drop policy if exists "study_materials_admin_delete" on storage.objects;
create policy "study_materials_admin_delete"
  on storage.objects for delete
  using (bucket_id = 'study-materials' and public.is_admin());

-- 9. RPC cập nhật tên hiển thị an toàn cho chính tài khoản đang đăng nhập
create or replace function public.update_my_profile_name(p_full_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := btrim(coalesce(p_full_name, ''));
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  if length(v_name) < 2 then
    raise exception 'Full name must be at least 2 characters';
  end if;

  update public.profiles
  set full_name = v_name
  where id = v_uid;
end;
$$;

grant execute on function public.update_my_profile_name(text) to authenticated;
