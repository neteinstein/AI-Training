-- Two kinds of trainer access.
--
--   global   : the whole back-office, every course, the people, the catalogue settings.
--   assigned : ("Pontual") only the courses a global trainer has given them, and nothing else.
--              A new trainer starts here, with no course, until one is given.
--
-- `course_trainers` (who teaches each course) is also what an assigned trainer may run. Every
-- rule that said "a trainer" now says "a global trainer" or "a trainer of this course", except
-- the few where any trainer is meant (reading profiles, not counting a trainer's own visits).

create type public.trainer_scope as enum ('global', 'assigned');

-- Everyone who is a trainer today keeps what they have: the whole back-office.
alter table public.profiles add column trainer_scope public.trainer_scope not null default 'global';
alter table public.profiles alter column trainer_scope set default 'assigned';

-- Who gave an assigned trainer the course. Rows from before have none.
alter table public.course_trainers
  add column created_by uuid references public.profiles (id) on delete set null;
create index course_trainers_created_by_idx on public.course_trainers (created_by);

-- ---------------------------------------------------------------------------------------------
-- Who the current user is, as a trainer
-- ---------------------------------------------------------------------------------------------
create function private.is_global_trainer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'trainer'
      and p.trainer_scope = 'global'
  );
$$;

-- The courses the current user runs: all of them for a global trainer, the ones they were given
-- for any other trainer, none for a learner.
create function private.managed_course_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.id
  from public.courses c
  where (select private.is_global_trainer())
  union
  select ct.course_id
  from public.course_trainers ct
  join public.profiles p on p.id = ct.user_id
  where ct.user_id = (select auth.uid())
    and p.role = 'trainer';
$$;

create function private.manages_course(target_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select target_course_id in (select private.managed_course_ids());
$$;

create function private.managed_module_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select mo.id
  from public.modules mo
  where mo.course_id in (select private.managed_course_ids());
$$;

create function private.managed_material_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select mt.id
  from public.materials mt
  join public.modules mo on mo.id = mt.module_id
  where mo.course_id in (select private.managed_course_ids());
$$;

create function private.managed_edition_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select ed.id
  from public.editions ed
  where ed.course_id in (select private.managed_course_ids());
$$;

-- Stored objects are keyed `{course_id}/...`.
create function private.manages_object(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select split_part(object_name, '/', 1)
    in (select m::text from private.managed_course_ids() as m);
$$;

revoke all on function private.is_global_trainer() from public;
revoke all on function private.managed_course_ids() from public;
revoke all on function private.manages_course(uuid) from public;
revoke all on function private.managed_module_ids() from public;
revoke all on function private.managed_material_ids() from public;
revoke all on function private.managed_edition_ids() from public;
revoke all on function private.manages_object(text) from public;
grant execute on function private.is_global_trainer() to authenticated, service_role;
grant execute on function private.managed_course_ids() to authenticated, service_role;
grant execute on function private.manages_course(uuid) to authenticated, service_role;
grant execute on function private.managed_module_ids() to authenticated, service_role;
grant execute on function private.managed_material_ids() to authenticated, service_role;
grant execute on function private.managed_edition_ids() to authenticated, service_role;
grant execute on function private.manages_object(text) to authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- course_trainers: a trainer sees who teaches the courses they run; a global trainer decides
-- ---------------------------------------------------------------------------------------------
-- Anyone who runs a course sees who else teaches it; only a global trainer changes that.
drop policy course_trainers_read on public.course_trainers;
drop policy course_trainers_insert on public.course_trainers;
drop policy course_trainers_delete on public.course_trainers;
create policy course_trainers_read on public.course_trainers for select to authenticated
  using ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()));
create policy course_trainers_insert on public.course_trainers for insert to authenticated
  with check ((select private.is_global_trainer()));
create policy course_trainers_delete on public.course_trainers for delete to authenticated
  using ((select private.is_global_trainer()));

-- A learner is shown the names of their course's trainers; a trainer, of a course they run.
create or replace function private.course_trainer_names(target_course_id uuid)
returns table (user_id uuid, full_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name
  from public.course_trainers ct
  join public.profiles p on p.id = ct.user_id
  where ct.course_id = target_course_id
    and p.role = 'trainer'
    and (
      private.manages_course(target_course_id)
      or target_course_id in (select private.accessible_course_ids())
    );
$$;

-- ---------------------------------------------------------------------------------------------
-- An enrolment only counts for a learner. A trainer enrolled before this (as an assigned trainer
-- was, to reach their course) is given the course instead, and the enrolment goes.
-- ---------------------------------------------------------------------------------------------
insert into public.course_trainers (course_id, user_id, created_by, created_at)
select e.course_id, e.user_id, e.created_by, e.created_at
from public.enrollments e
join public.profiles p on p.id = e.user_id
where p.role = 'trainer'
on conflict do nothing;

delete from public.enrollments e
using public.profiles p
where p.id = e.user_id and p.role = 'trainer';

-- Enrolling a trainer (an invitation that names courses, the seed) gives them the course
-- instead, when a global trainer (or the server itself) asks. Anyone else is refused.
create function private.enrollment_of_trainer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.profiles p where p.id = new.user_id and p.role = 'trainer') then
    if (select auth.uid()) is not null and not (select private.is_global_trainer()) then
      raise exception 'only a global trainer can give a trainer a course'
        using errcode = '42501';
    end if;
    insert into public.course_trainers (course_id, user_id, created_by)
    values (new.course_id, new.user_id, coalesce(new.created_by, (select auth.uid())))
    on conflict do nothing;
    return null;
  end if;
  return new;
end;
$$;

create trigger enrollments_of_trainer
  before insert on public.enrollments
  for each row execute function private.enrollment_of_trainer();

-- Someone who stops being a trainer starts again from "assigned" if they come back. Their
-- course_trainers rows stay, and stop counting while they are not a trainer, as before.
create function private.reset_trainer_scope()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role <> 'trainer' then
    new.trainer_scope := 'assigned';
  end if;
  return new;
end;
$$;

create trigger profiles_reset_trainer_scope
  before update of role on public.profiles
  for each row execute function private.reset_trainer_scope();

-- ---------------------------------------------------------------------------------------------
-- There is always a global trainer
-- ---------------------------------------------------------------------------------------------
drop trigger profiles_guard_last_trainer on public.profiles;

create or replace function private.guard_last_trainer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'trainer' and old.trainer_scope = 'global'
     and (tg_op = 'DELETE' or new.role <> 'trainer' or new.trainer_scope <> 'global') then
    -- Serialise concurrent changes so two global trainers cannot demote each other at once.
    perform pg_advisory_xact_lock(hashtextextended('private.guard_last_trainer', 0));
    if not exists (
      select 1 from public.profiles p
      where p.role = 'trainer' and p.trainer_scope = 'global' and p.id <> old.id
    ) then
      raise exception 'cannot remove the last global trainer'
        using errcode = 'P0001', hint = 'last_trainer';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger profiles_guard_last_trainer
  before update of role, trainer_scope or delete on public.profiles
  for each row execute function private.guard_last_trainer();

-- ---------------------------------------------------------------------------------------------
-- Changing roles and access: global trainers only
-- ---------------------------------------------------------------------------------------------
create or replace function private.set_user_role(target uuid, new_role public.user_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_global_trainer()) then
    raise exception 'only global trainers can change roles' using errcode = '42501';
  end if;

  update public.profiles set role = new_role where id = target;
  if not found then
    raise exception 'user not found' using errcode = 'P0002';
  end if;
end;
$$;

create function private.set_trainer_scope(target uuid, new_scope public.trainer_scope)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_global_trainer()) then
    raise exception 'only global trainers can change access' using errcode = '42501';
  end if;

  update public.profiles set trainer_scope = new_scope where id = target and role = 'trainer';
  if not found then
    raise exception 'trainer not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function private.set_trainer_scope(uuid, public.trainer_scope) from public;
grant execute on function private.set_trainer_scope(uuid, public.trainer_scope) to authenticated;

create function public.set_trainer_scope(target uuid, new_scope public.trainer_scope)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.set_trainer_scope(target, new_scope);
$$;

revoke all on function public.set_trainer_scope(uuid, public.trainer_scope) from public, anon;
grant execute on function public.set_trainer_scope(uuid, public.trainer_scope) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- Profiles: any trainer reads them (to add people to a course); only a global trainer edits
-- someone else's
-- ---------------------------------------------------------------------------------------------
drop policy profiles_update on public.profiles;
create policy profiles_update on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select private.is_global_trainer()))
  with check (id = (select auth.uid()) or (select private.is_global_trainer()));

-- ---------------------------------------------------------------------------------------------
-- Catalogue settings and requests: global trainers only
-- ---------------------------------------------------------------------------------------------
drop policy areas_insert on public.areas;
drop policy areas_update on public.areas;
drop policy areas_delete on public.areas;
create policy areas_insert on public.areas for insert to authenticated
  with check ((select private.is_global_trainer()));
create policy areas_update on public.areas for update to authenticated
  using ((select private.is_global_trainer())) with check ((select private.is_global_trainer()));
create policy areas_delete on public.areas for delete to authenticated
  using ((select private.is_global_trainer()));

drop policy levels_insert on public.levels;
drop policy levels_update on public.levels;
drop policy levels_delete on public.levels;
create policy levels_insert on public.levels for insert to authenticated
  with check ((select private.is_global_trainer()));
create policy levels_update on public.levels for update to authenticated
  using ((select private.is_global_trainer())) with check ((select private.is_global_trainer()));
create policy levels_delete on public.levels for delete to authenticated
  using ((select private.is_global_trainer()));

drop policy info_requests_read on public.info_requests;
drop policy info_requests_update on public.info_requests;
drop policy info_requests_delete on public.info_requests;
create policy info_requests_read on public.info_requests for select to authenticated
  using ((select private.is_global_trainer()));
create policy info_requests_update on public.info_requests for update to authenticated
  using ((select private.is_global_trainer())) with check ((select private.is_global_trainer()));
create policy info_requests_delete on public.info_requests for delete to authenticated
  using ((select private.is_global_trainer()));

-- ---------------------------------------------------------------------------------------------
-- Courses: a global trainer creates and deletes them; a trainer of the course edits it
-- ---------------------------------------------------------------------------------------------
drop policy courses_read on public.courses;
drop policy courses_insert on public.courses;
drop policy courses_update on public.courses;
drop policy courses_delete on public.courses;
create policy courses_read on public.courses for select to authenticated
  using (
    status = 'published'
    or (select private.is_global_trainer())
    or id in (select private.managed_course_ids())
    or (status = 'unlisted' and id in (select private.enrolled_course_ids()))
  );
create policy courses_insert on public.courses for insert to authenticated
  with check ((select private.is_global_trainer()));
create policy courses_update on public.courses for update to authenticated
  using ((select private.is_global_trainer()) or id in (select private.managed_course_ids()))
  with check ((select private.is_global_trainer()) or id in (select private.managed_course_ids()));
create policy courses_delete on public.courses for delete to authenticated
  using ((select private.is_global_trainer()));

drop policy enrollments_read on public.enrollments;
drop policy enrollments_insert on public.enrollments;
drop policy enrollments_update on public.enrollments;
drop policy enrollments_delete on public.enrollments;
create policy enrollments_read on public.enrollments for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_global_trainer())
    or course_id in (select private.managed_course_ids())
  );
create policy enrollments_insert on public.enrollments for insert to authenticated
  with check ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()));
create policy enrollments_update on public.enrollments for update to authenticated
  using ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()))
  with check ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()));
create policy enrollments_delete on public.enrollments for delete to authenticated
  using ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()));

-- ---------------------------------------------------------------------------------------------
-- Content
-- ---------------------------------------------------------------------------------------------
drop policy modules_read on public.modules;
drop policy modules_insert on public.modules;
drop policy modules_update on public.modules;
drop policy modules_delete on public.modules;
create policy modules_read on public.modules for select to authenticated
  using (
    (select private.is_global_trainer())
    or course_id in (select private.managed_course_ids())
    or course_id in (select private.accessible_course_ids())
  );
create policy modules_insert on public.modules for insert to authenticated
  with check ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()));
create policy modules_update on public.modules for update to authenticated
  using ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()))
  with check ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()));
create policy modules_delete on public.modules for delete to authenticated
  using ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()));

drop policy materials_read on public.materials;
drop policy materials_insert on public.materials;
drop policy materials_update on public.materials;
drop policy materials_delete on public.materials;
create policy materials_read on public.materials for select to authenticated
  using (
    (select private.is_global_trainer())
    or module_id in (select private.managed_module_ids())
    or id in (select private.visible_material_ids())
  );
create policy materials_insert on public.materials for insert to authenticated
  with check ((select private.is_global_trainer()) or module_id in (select private.managed_module_ids()));
create policy materials_update on public.materials for update to authenticated
  using ((select private.is_global_trainer()) or module_id in (select private.managed_module_ids()))
  with check ((select private.is_global_trainer()) or module_id in (select private.managed_module_ids()));
create policy materials_delete on public.materials for delete to authenticated
  using ((select private.is_global_trainer()) or module_id in (select private.managed_module_ids()));

-- ---------------------------------------------------------------------------------------------
-- Editions
-- ---------------------------------------------------------------------------------------------
drop policy editions_read on public.editions;
drop policy editions_insert on public.editions;
drop policy editions_update on public.editions;
drop policy editions_delete on public.editions;
create policy editions_read on public.editions for select to authenticated
  using (
    (select private.is_global_trainer())
    or course_id in (select private.managed_course_ids())
    or id in (select private.my_edition_ids())
    or (is_listed
      and course_id in (select c.id from public.courses c where c.status = 'published'))
  );
create policy editions_insert on public.editions for insert to authenticated
  with check ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()));
create policy editions_update on public.editions for update to authenticated
  using ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()))
  with check ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()));
create policy editions_delete on public.editions for delete to authenticated
  using ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()));

drop policy edition_hidden_materials_read on public.edition_hidden_materials;
drop policy edition_hidden_materials_insert on public.edition_hidden_materials;
drop policy edition_hidden_materials_delete on public.edition_hidden_materials;
create policy edition_hidden_materials_read on public.edition_hidden_materials
  for select to authenticated using ((select private.is_global_trainer()) or edition_id in (select private.managed_edition_ids()));
create policy edition_hidden_materials_insert on public.edition_hidden_materials
  for insert to authenticated with check ((select private.is_global_trainer()) or edition_id in (select private.managed_edition_ids()));
create policy edition_hidden_materials_delete on public.edition_hidden_materials
  for delete to authenticated using ((select private.is_global_trainer()) or edition_id in (select private.managed_edition_ids()));

-- ---------------------------------------------------------------------------------------------
-- Stored files and their cleanup outbox
-- ---------------------------------------------------------------------------------------------
drop policy course_materials_read on storage.objects;
drop policy course_materials_insert on storage.objects;
drop policy course_materials_update on storage.objects;
drop policy course_materials_delete on storage.objects;
create policy course_materials_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'course-materials'
    and (((select private.is_global_trainer()) or private.manages_object(name)) or private.can_read_material_object(name))
  );
create policy course_materials_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'course-materials' and ((select private.is_global_trainer()) or private.manages_object(name)));
create policy course_materials_update on storage.objects
  for update to authenticated
  using (bucket_id = 'course-materials' and ((select private.is_global_trainer()) or private.manages_object(name)))
  with check (bucket_id = 'course-materials' and ((select private.is_global_trainer()) or private.manages_object(name)));
create policy course_materials_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'course-materials' and ((select private.is_global_trainer()) or private.manages_object(name)));

-- A deleted course leaves its files here with no course to match, so those are a global
-- trainer's to clear.
drop policy storage_deletions_read on public.storage_deletions;
drop policy storage_deletions_delete on public.storage_deletions;
create policy storage_deletions_read on public.storage_deletions
  for select to authenticated
  using ((select private.is_global_trainer()) or private.manages_object(object_path));
create policy storage_deletions_delete on public.storage_deletions
  for delete to authenticated
  using ((select private.is_global_trainer()) or private.manages_object(object_path));

-- ---------------------------------------------------------------------------------------------
-- Quizzes
-- ---------------------------------------------------------------------------------------------
drop policy quiz_questions_read on public.quiz_questions;
drop policy quiz_options_read on public.quiz_options;
drop policy quiz_question_keys_read on public.quiz_question_keys;
drop policy quiz_attempts_read on public.quiz_attempts;
create policy quiz_questions_read on public.quiz_questions for select to authenticated
  using (
    (select private.is_global_trainer())
    or material_id in (select private.managed_material_ids())
    or material_id in (select private.visible_material_ids())
  );
create policy quiz_options_read on public.quiz_options for select to authenticated
  using (question_id in (select q.id from public.quiz_questions q));
create policy quiz_question_keys_read on public.quiz_question_keys for select to authenticated
  using (
    question_id in (
      select q.id from public.quiz_questions q
      where q.material_id in (select private.managed_material_ids())
    )
  );
create policy quiz_attempts_read on public.quiz_attempts for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_global_trainer())
    or material_id in (select private.managed_material_ids())
  );

create or replace function private.save_quiz(target_material_id uuid, questions jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_question jsonb;
  v_option jsonb;
  v_question_no integer;
  v_option_no integer;
  v_question_id uuid;
  v_option_id uuid;
  v_correct_count integer;
  v_correct uuid[];
  v_saved integer := 0;
begin
  if not (select private.is_trainer()) then
    raise exception 'only trainers can edit quizzes' using errcode = '42501';
  end if;

  -- The lock keeps two saves, or a save and a submission, from interleaving.
  perform 1 from public.materials mt
  where mt.id = target_material_id and mt.kind = 'quiz'
  for update of mt;
  if not found then
    raise exception 'quiz not found' using errcode = 'P0002';
  end if;
  if not (target_material_id in (select private.managed_material_ids())) then
    raise exception 'only trainers of the course can edit its quizzes' using errcode = '42501';
  end if;

  if questions is null or jsonb_typeof(questions) <> 'array' then
    raise exception 'questions must be a list' using errcode = '22023';
  end if;
  if jsonb_array_length(questions) = 0 then
    raise exception 'a quiz needs at least one question' using errcode = '23514';
  end if;

  -- Options and keys go with their questions. Every question gets a new id, which is how a form
  -- opened before this save is recognised as out of date.
  delete from public.quiz_questions q where q.material_id = target_material_id;

  for v_question, v_question_no in
    select t.elem, t.ord
    from jsonb_array_elements(questions) with ordinality as t (elem, ord)
    order by t.ord
  loop
    if jsonb_typeof(v_question) <> 'object'
       or jsonb_typeof(v_question -> 'options') is distinct from 'array' then
      raise exception 'question % is not well formed', v_question_no using errcode = '22023';
    end if;
    if jsonb_array_length(v_question -> 'options') < 2 then
      raise exception 'question % needs at least two options', v_question_no
        using errcode = '23514';
    end if;

    select count(*) filter (where (o.elem -> 'correct') = 'true'::jsonb)
    into v_correct_count
    from jsonb_array_elements(v_question -> 'options') as o (elem);
    if v_correct_count = 0 then
      raise exception 'question % needs at least one correct option', v_question_no
        using errcode = '23514';
    end if;

    insert into public.quiz_questions
      (material_id, sort_order, prompt_pt, prompt_en, allows_multiple)
    values (
      target_material_id,
      v_question_no,
      nullif(btrim(v_question ->> 'prompt_pt'), ''),
      nullif(btrim(v_question ->> 'prompt_en'), ''),
      v_correct_count > 1 or coalesce((v_question -> 'multiple') = 'true'::jsonb, false)
    )
    returning id into v_question_id;

    v_correct := '{}'::uuid[];
    for v_option, v_option_no in
      select t.elem, t.ord
      from jsonb_array_elements(v_question -> 'options') with ordinality as t (elem, ord)
      order by t.ord
    loop
      insert into public.quiz_options (question_id, sort_order, label_pt, label_en)
      values (
        v_question_id,
        v_option_no,
        nullif(btrim(v_option ->> 'label_pt'), ''),
        nullif(btrim(v_option ->> 'label_en'), '')
      )
      returning id into v_option_id;

      if (v_option -> 'correct') = 'true'::jsonb then
        v_correct := array_append(v_correct, v_option_id);
      end if;
    end loop;

    insert into public.quiz_question_keys
      (question_id, correct_option_ids, explanation_pt, explanation_en)
    values (
      v_question_id,
      v_correct,
      nullif(btrim(v_question ->> 'explanation_pt'), ''),
      nullif(btrim(v_question ->> 'explanation_en'), '')
    );

    v_saved := v_saved + 1;
  end loop;

  return v_saved;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- Progress, for the trainers of the course
-- ---------------------------------------------------------------------------------------------
create or replace function private.course_progress(target_course_id uuid)
returns table (
  user_id uuid,
  edition_id uuid,
  total_materials integer,
  done_materials integer,
  last_activity_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    e.user_id,
    e.edition_id,
    count(em.material_id)::integer,
    count(p.completed_at)::integer,
    max(p.last_opened_at)
  from public.enrollments e
  left join private.edition_materials em on em.edition_id = e.edition_id
  left join public.material_progress p
    on p.user_id = e.user_id and p.material_id = em.material_id
  where e.course_id = target_course_id
    and private.manages_course(target_course_id)
  group by e.user_id, e.edition_id;
$$;

create or replace function private.learner_progress(target_course_id uuid, target_user_id uuid)
returns table (
  material_id uuid,
  opened_at timestamptz,
  last_opened_at timestamptz,
  completed_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select em.material_id, p.opened_at, p.last_opened_at, p.completed_at
  from public.enrollments e
  join private.edition_materials em on em.edition_id = e.edition_id
  left join public.material_progress p
    on p.user_id = e.user_id and p.material_id = em.material_id
  where e.course_id = target_course_id
    and e.user_id = target_user_id
    and private.manages_course(target_course_id);
$$;

drop policy material_progress_read on public.material_progress;
create policy material_progress_read on public.material_progress for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_global_trainer())
    or material_id in (select private.managed_material_ids())
  );

-- A trainer tries a quiz (nothing is kept) only in a course they run.
create or replace function private.submit_quiz(target_material_id uuid, answers jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_trainer boolean := target_material_id in (select private.managed_material_ids());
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
  if v_trainer then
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

  if not v_trainer then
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
-- Conversations: the trainers of the course read and answer them
-- ---------------------------------------------------------------------------------------------
drop policy conversations_read on public.conversations;
drop policy conversations_delete on public.conversations;
drop policy conversation_messages_read on public.conversation_messages;
create policy conversations_read on public.conversations for select to authenticated
  using (
    learner_id = (select auth.uid())
    or (select private.is_global_trainer())
    or course_id in (select private.managed_course_ids())
  );
create policy conversations_delete on public.conversations for delete to authenticated
  using ((select private.is_global_trainer()) or course_id in (select private.managed_course_ids()));
-- A message is readable when its conversation is (the inner query runs under the policy above).
create policy conversation_messages_read on public.conversation_messages
  for select to authenticated
  using (conversation_id in (select c.id from public.conversations c));

create or replace function private.answer_conversation(target_conversation_id uuid, message text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_body text := btrim(coalesce(message, ''), E' \t\n\r');
  v_now timestamptz := clock_timestamp();
  v_message uuid;
begin
  if v_user is null or not (select private.is_trainer()) then
    raise exception 'only trainers answer conversations' using errcode = '42501';
  end if;
  if not exists (select 1 from public.conversations c where c.id = target_conversation_id) then
    raise exception 'conversation not found' using errcode = 'P0002';
  end if;
  if not exists (
    select 1 from public.conversations c
    where c.id = target_conversation_id
      and c.course_id in (select private.managed_course_ids())
  ) then
    raise exception 'only trainers of the course answer its conversations' using errcode = '42501';
  end if;
  if v_body = '' or char_length(v_body) > 4000 then
    raise exception 'a message has between 1 and 4000 characters' using errcode = '23514';
  end if;

  -- Updated first: the row is then held until the message is in, so two messages written at
  -- the same moment go in one after the other.
  update public.conversations c
  set last_message_at = v_now,
      unanswered_since = null,
      -- Unread since the first answer the learner has not seen, not since the latest.
      unread_since = coalesce(c.unread_since, v_now)
  where c.id = target_conversation_id;
  if not found then
    raise exception 'conversation not found' using errcode = 'P0002';
  end if;

  insert into public.conversation_messages
    (conversation_id, author_id, from_trainer, body, created_at)
  values (target_conversation_id, v_user, true, v_body, v_now)
  returning id into v_message;

  return v_message;
end;
$$;

create or replace function private.mark_conversation_answered(target_conversation_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_trainer()) then
    raise exception 'only trainers set conversations aside' using errcode = '42501';
  end if;
  update public.conversations c
  set unanswered_since = null
  where c.id = target_conversation_id
    and c.course_id in (select private.managed_course_ids())
    and c.unanswered_since is not null;
  return found;
end;
$$;

create or replace function private.conversation_thread(target_conversation_id uuid)
returns table (
  id uuid,
  from_trainer boolean,
  author_id uuid,
  author_name text,
  body text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.id, m.from_trainer, m.author_id, coalesce(p.full_name, ''), m.body, m.created_at
  from public.conversations c
  join public.conversation_messages m on m.conversation_id = c.id
  left join public.profiles p on p.id = m.author_id
  where c.id = target_conversation_id
    and (c.learner_id = (select auth.uid())
      or c.course_id in (select private.managed_course_ids()))
  order by m.created_at, m.id;
$$;
