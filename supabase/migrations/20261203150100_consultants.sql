-- Consultants: people who check a course's content and say what they think of it.
--
-- A global trainer gives a consultant courses, as they give an assigned trainer theirs
-- (`course_consultants`). In those courses a consultant reads the content as a trainer of the
-- course does: drafts, hidden and trainer-only materials, editions, quizzes (tried, never kept)
-- and stored files. They change none of it, and they see nothing about people: no learners,
-- enrolments, progress, quiz results or messages, and no profile but their own.
--
-- What a consultant writes is feedback (`course_feedback`), on the whole course or on one of
-- its materials. The trainers of the course read it and mark it as dealt with.
--
-- Like `course_trainers`, a row of `course_consultants` only counts while its person is a
-- consultant. Nothing is deleted when a role changes; whoever reads the table checks the role.

create table public.course_consultants (
  course_id uuid not null references public.courses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- The global trainer who gave the course.
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (course_id, user_id)
);

create index course_consultants_user_idx on public.course_consultants (user_id);
create index course_consultants_created_by_idx on public.course_consultants (created_by);

-- ---------------------------------------------------------------------------------------------
-- What the current user consults
-- ---------------------------------------------------------------------------------------------
create function private.consulted_course_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select cc.course_id
  from public.course_consultants cc
  join public.profiles p on p.id = cc.user_id
  where cc.user_id = (select auth.uid())
    and p.role = 'consultant';
$$;

create function private.consulted_module_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select mo.id
  from public.modules mo
  where mo.course_id in (select private.consulted_course_ids());
$$;

create function private.consulted_material_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select mt.id
  from public.materials mt
  join public.modules mo on mo.id = mt.module_id
  where mo.course_id in (select private.consulted_course_ids());
$$;

create function private.consulted_edition_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select ed.id
  from public.editions ed
  where ed.course_id in (select private.consulted_course_ids());
$$;

-- Stored objects are keyed `{course_id}/...`.
create function private.consults_object(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select split_part(object_name, '/', 1)
    in (select c::text from private.consulted_course_ids() as c);
$$;

revoke all on function private.consulted_course_ids() from public;
revoke all on function private.consulted_module_ids() from public;
revoke all on function private.consulted_material_ids() from public;
revoke all on function private.consulted_edition_ids() from public;
revoke all on function private.consults_object(text) from public;
grant execute on function private.consulted_course_ids() to authenticated, service_role;
grant execute on function private.consulted_module_ids() to authenticated, service_role;
grant execute on function private.consulted_material_ids() to authenticated, service_role;
grant execute on function private.consulted_edition_ids() to authenticated, service_role;
grant execute on function private.consults_object(text) to authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- course_consultants: a global trainer decides; the course's trainers and the consultant see it
-- ---------------------------------------------------------------------------------------------
alter table public.course_consultants enable row level security;

revoke all on table public.course_consultants from anon, authenticated, service_role;
-- A row is added or removed, never changed.
grant select, insert, delete on table public.course_consultants to authenticated;
grant select, insert, update, delete on table public.course_consultants to service_role;

create policy course_consultants_read on public.course_consultants for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_global_trainer())
    or course_id in (select private.managed_course_ids())
  );
create policy course_consultants_insert on public.course_consultants for insert to authenticated
  with check ((select private.is_global_trainer()));
create policy course_consultants_delete on public.course_consultants for delete to authenticated
  using ((select private.is_global_trainer()));

-- Enrolling a consultant (an invitation that names courses) gives them the courses to consult
-- instead, when a global trainer (or the server itself) asks. Anyone else is refused.
create function private.enrollment_of_consultant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.profiles p where p.id = new.user_id and p.role = 'consultant'
  ) then
    if (select auth.uid()) is not null and not (select private.is_global_trainer()) then
      raise exception 'only a global trainer can give a consultant a course'
        using errcode = '42501';
    end if;
    insert into public.course_consultants (course_id, user_id, created_by)
    values (new.course_id, new.user_id, coalesce(new.created_by, (select auth.uid())))
    on conflict do nothing;
    return null;
  end if;
  return new;
end;
$$;

revoke all on function private.enrollment_of_consultant() from public;

create trigger enrollments_of_consultant
  before insert on public.enrollments
  for each row execute function private.enrollment_of_consultant();

-- Anyone who becomes a learner while in no course starts a year of their own (see
-- 20261128120000_learner_retention.sql), a consultant as much as a trainer: otherwise the year
-- would count from when their account was made.
create or replace function private.track_demotion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role <> 'learner' and new.role = 'learner'
     and not exists (select 1 from public.enrollments e where e.user_id = new.id) then
    new.unenrolled_at := now();
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Reading a consulted course: the same content its trainers read, nothing about people
-- ---------------------------------------------------------------------------------------------
drop policy courses_read on public.courses;
create policy courses_read on public.courses for select to authenticated
  using (
    status = 'published'
    or (select private.is_global_trainer())
    or id in (select private.managed_course_ids())
    or id in (select private.consulted_course_ids())
    or (status = 'unlisted' and id in (select private.enrolled_course_ids()))
  );

drop policy modules_read on public.modules;
create policy modules_read on public.modules for select to authenticated
  using (
    (select private.is_global_trainer())
    or course_id in (select private.managed_course_ids())
    or course_id in (select private.consulted_course_ids())
    or course_id in (select private.accessible_course_ids())
  );

drop policy materials_read on public.materials;
create policy materials_read on public.materials for select to authenticated
  using (
    (select private.is_global_trainer())
    or module_id in (select private.managed_module_ids())
    or module_id in (select private.consulted_module_ids())
    or id in (select private.visible_material_ids())
  );

drop policy editions_read on public.editions;
create policy editions_read on public.editions for select to authenticated
  using (
    (select private.is_global_trainer())
    or course_id in (select private.managed_course_ids())
    or course_id in (select private.consulted_course_ids())
    or id in (select private.my_edition_ids())
    or (is_listed
      and course_id in (select c.id from public.courses c where c.status = 'published'))
  );

drop policy edition_hidden_materials_read on public.edition_hidden_materials;
create policy edition_hidden_materials_read on public.edition_hidden_materials
  for select to authenticated
  using (
    (select private.is_global_trainer())
    or edition_id in (select private.managed_edition_ids())
    or edition_id in (select private.consulted_edition_ids())
  );

-- The questions and their options. Which are right a consultant learns as a trainer does: by
-- trying the quiz (below), not by reading the keys.
drop policy quiz_questions_read on public.quiz_questions;
create policy quiz_questions_read on public.quiz_questions for select to authenticated
  using (
    (select private.is_global_trainer())
    or material_id in (select private.managed_material_ids())
    or material_id in (select private.consulted_material_ids())
    or material_id in (select private.visible_material_ids())
  );

drop policy course_materials_read on storage.objects;
create policy course_materials_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'course-materials'
    and (
      (select private.is_global_trainer())
      or private.manages_object(name)
      or private.consults_object(name)
      or private.can_read_material_object(name)
    )
  );

-- A consultant tries a quiz of a course they consult as a trainer does: graded, nothing kept.
create or replace function private.submit_quiz(target_material_id uuid, answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_trying boolean := target_material_id in (select private.managed_material_ids())
    or target_material_id in (select private.consulted_material_ids());
  v_edition uuid;
  v_total integer;
  v_right integer;
  v_detail jsonb;
  v_attempt_id uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  -- The same rule as reading. One answer for "does not exist" and "not yours".
  if v_trying then
    perform 1 from public.materials mt
    where mt.id = target_material_id and mt.kind = 'quiz';
  else
    select lm.edition_id into v_edition
    from private.learner_materials lm
    where lm.user_id = v_user
      and lm.material_id = target_material_id
      and lm.kind = 'quiz';
  end if;
  if not found then
    raise exception 'quiz not found' using errcode = 'P0002';
  end if;

  -- Waits for a save in progress; a save waits for this submission.
  perform 1 from public.materials mt where mt.id = target_material_id for key share of mt;

  if answers is null or jsonb_typeof(answers) <> 'object' then
    raise exception 'answers must map each question to its chosen options'
      using errcode = '22023';
  end if;
  if exists (
    select 1 from jsonb_each(answers) as a (question_key, chosen)
    where jsonb_typeof(a.chosen) <> 'array'
  ) then
    raise exception 'answers must map each question to its chosen options'
      using errcode = '22023';
  end if;

  -- Exactly the questions of the quiz as it is now, no more and no fewer.
  if (select array_agg(q.id::text order by q.id::text)
      from public.quiz_questions q
      where q.material_id = target_material_id)
     is distinct from
     (select array_agg(k.question_key order by k.question_key)
      from jsonb_object_keys(answers) as k (question_key)) then
    raise exception 'the quiz has changed since it was opened'
      using errcode = 'P0001', hint = 'quiz_changed';
  end if;

  select
    count(*)::integer,
    (count(*) filter (where g.is_right))::integer,
    jsonb_agg(
      jsonb_build_object(
        'question_id', g.id,
        'prompt_pt', g.prompt_pt,
        'prompt_en', g.prompt_en,
        'allows_multiple', g.allows_multiple,
        'is_correct', g.is_right,
        'explanation_pt', g.explanation_pt,
        'explanation_en', g.explanation_en,
        'options', g.options
      )
      order by g.sort_order
    )
  into v_total, v_right, v_detail
  from (
    select
      q.id, q.sort_order, q.prompt_pt, q.prompt_en, q.allows_multiple,
      k.explanation_pt, k.explanation_en,
      -- Full credit only when the chosen set is exactly the correct set.
      (c.chosen @> k.correct_option_ids and c.chosen <@ k.correct_option_ids) as is_right,
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', o.id,
            'label_pt', o.label_pt,
            'label_en', o.label_en,
            'chosen', o.id = any (c.chosen),
            'correct', o.id = any (k.correct_option_ids)
          )
          order by o.sort_order
        )
        from public.quiz_options o
        where o.question_id = q.id
      ) as options
    from public.quiz_questions q
    join public.quiz_question_keys k on k.question_id = q.id
    cross join lateral (
      select coalesce(array_agg(distinct x.option_id::uuid), '{}'::uuid[]) as chosen
      from jsonb_array_elements_text(answers -> (q.id::text)) as x (option_id)
    ) c
    where q.material_id = target_material_id
  ) g;

  if v_total = 0 then
    raise exception 'this quiz has no questions yet' using errcode = 'P0002';
  end if;

  if not v_trying then
    insert into public.quiz_attempts
      (user_id, material_id, edition_id, correct_count, question_count, detail)
    values (v_user, target_material_id, v_edition, v_right, v_total, v_detail)
    returning id into v_attempt_id;

    -- A submitted attempt is what makes a quiz count as done.
    insert into public.material_progress as p (user_id, material_id, completed_at)
    values (v_user, target_material_id, now())
    on conflict (user_id, material_id) do update
      set completed_at = coalesce(p.completed_at, excluded.completed_at),
          last_opened_at = excluded.last_opened_at;
  end if;

  return jsonb_build_object(
    'attempt_id', v_attempt_id,
    'correct_count', v_right,
    'question_count', v_total,
    'detail', v_detail
  );
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Feedback
-- ---------------------------------------------------------------------------------------------
create table public.course_feedback (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  -- The material it is about; empty when it is about the course as a whole. It goes with the
  -- material: there is nothing left to fix.
  material_id uuid references public.materials (id) on delete cascade,
  -- Empty once the consultant's account is removed; what they wrote stays.
  author_id uuid references public.profiles (id) on delete set null,
  body text not null,
  created_at timestamptz not null default now(),
  -- Set by a trainer of the course once it has been dealt with.
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id) on delete set null,
  constraint course_feedback_body_length check (
    body ~ '[^[:space:]]' and char_length(body) <= 4000
  )
);

create index course_feedback_course_idx on public.course_feedback (course_id, created_at);
create index course_feedback_material_idx on public.course_feedback (material_id);
create index course_feedback_author_idx on public.course_feedback (author_id);
create index course_feedback_resolved_by_idx on public.course_feedback (resolved_by);

alter table public.course_feedback enable row level security;

revoke all on table public.course_feedback from anon, authenticated, service_role;
-- Read, and delete (by row level security): written and resolved only by the functions below.
grant select, delete on table public.course_feedback to authenticated;
grant select, insert, update, delete on table public.course_feedback to service_role;

-- A consultant reads what they wrote; the trainers of the course read all of it.
create policy course_feedback_read on public.course_feedback for select to authenticated
  using (
    author_id = (select auth.uid())
    or (select private.is_global_trainer())
    or course_id in (select private.managed_course_ids())
  );
-- A consultant takes back what they wrote while it is still open; the trainers delete any.
create policy course_feedback_delete on public.course_feedback for delete to authenticated
  using (
    (author_id = (select auth.uid()) and resolved_at is null)
    or (select private.is_global_trainer())
    or course_id in (select private.managed_course_ids())
  );

-- A consultant writes about a course they consult, or (naming it) one of its materials. Answers
-- the id.
create function private.leave_course_feedback(
  target_course_id uuid,
  message text,
  target_material_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_body text := btrim(coalesce(message, ''), E' \t\n\r');
  v_id uuid;
begin
  if v_user is null or not exists (
    select 1 from public.profiles p where p.id = v_user and p.role = 'consultant'
  ) then
    raise exception 'only consultants leave feedback' using errcode = '42501';
  end if;
  -- One answer for "does not exist" and "not yours".
  if target_course_id is null
     or not (target_course_id in (select private.consulted_course_ids())) then
    raise exception 'course not found' using errcode = 'P0002';
  end if;
  if target_material_id is not null and not exists (
    select 1
    from public.materials mt
    join public.modules mo on mo.id = mt.module_id
    where mt.id = target_material_id and mo.course_id = target_course_id
  ) then
    raise exception 'material not found' using errcode = 'P0002';
  end if;
  if v_body = '' or char_length(v_body) > 4000 then
    raise exception 'feedback has between 1 and 4000 characters' using errcode = '23514';
  end if;

  insert into public.course_feedback (course_id, material_id, author_id, body)
  values (target_course_id, target_material_id, v_user, v_body)
  returning id into v_id;
  return v_id;
end;
$$;

-- A trainer of the course marks feedback as dealt with, or opens it again. True when it
-- changed.
create function private.resolve_course_feedback(target_feedback_id uuid, resolved boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_trainer()) then
    raise exception 'only trainers resolve feedback' using errcode = '42501';
  end if;
  if resolved then
    update public.course_feedback f
    set resolved_at = now(), resolved_by = (select auth.uid())
    where f.id = target_feedback_id
      and f.course_id in (select private.managed_course_ids())
      and f.resolved_at is null;
  else
    update public.course_feedback f
    set resolved_at = null, resolved_by = null
    where f.id = target_feedback_id
      and f.course_id in (select private.managed_course_ids())
      and f.resolved_at is not null;
  end if;
  return found;
end;
$$;

revoke all on function private.leave_course_feedback(uuid, text, uuid) from public;
revoke all on function private.resolve_course_feedback(uuid, boolean) from public;
grant execute on function private.leave_course_feedback(uuid, text, uuid) to authenticated;
grant execute on function private.resolve_course_feedback(uuid, boolean) to authenticated;

create function public.leave_course_feedback(
  target_course_id uuid,
  message text,
  target_material_id uuid default null
)
returns uuid
language sql
security invoker
set search_path = ''
as $$
  select private.leave_course_feedback(target_course_id, message, target_material_id);
$$;

create function public.resolve_course_feedback(target_feedback_id uuid, resolved boolean)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  select private.resolve_course_feedback(target_feedback_id, resolved);
$$;

revoke all on function public.leave_course_feedback(uuid, text, uuid) from public, anon;
revoke all on function public.resolve_course_feedback(uuid, boolean) from public, anon;
grant execute on function public.leave_course_feedback(uuid, text, uuid) to authenticated;
grant execute on function public.resolve_course_feedback(uuid, boolean) to authenticated;
