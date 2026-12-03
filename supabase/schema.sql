


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "private";


ALTER SCHEMA "private" OWNER TO "postgres";


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE TYPE "public"."course_status" AS ENUM (
    'draft',
    'published',
    'unlisted'
);


ALTER TYPE "public"."course_status" OWNER TO "postgres";


CREATE TYPE "public"."material_kind" AS ENUM (
    'file',
    'video',
    'embed',
    'link',
    'page',
    'quiz'
);


ALTER TYPE "public"."material_kind" OWNER TO "postgres";


CREATE TYPE "public"."request_status" AS ENUM (
    'new',
    'contacted',
    'invited',
    'archived'
);


ALTER TYPE "public"."request_status" OWNER TO "postgres";


CREATE TYPE "public"."trainer_scope" AS ENUM (
    'global',
    'assigned'
);


ALTER TYPE "public"."trainer_scope" OWNER TO "postgres";


CREATE TYPE "public"."user_role" AS ENUM (
    'learner',
    'trainer',
    'consultant'
);


ALTER TYPE "public"."user_role" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."access_ends_on"("target_user" "uuid") RETURNS "date"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select (private.last_training_day(target_user) + interval '2 months')::date;
$$;


ALTER FUNCTION "private"."access_ends_on"("target_user" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."accessible_course_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select e.course_id
  from public.enrollments e
  join public.courses c on c.id = e.course_id
  where e.user_id = (select auth.uid())
    and c.status in ('published', 'unlisted')
    and private.has_open_access(e.user_id);
$$;


ALTER FUNCTION "private"."accessible_course_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."answer_conversation"("target_conversation_id" "uuid", "message" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."answer_conversation"("target_conversation_id" "uuid", "message" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."can_read_material_object"("object_name" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select exists (
    select 1
    from private.learner_materials lm
    where lm.user_id = (select auth.uid())
      and lm.kind = 'file'
      and (lm.storage_path = object_name or lm.storage_path_en = object_name)
  );
$$;


ALTER FUNCTION "private"."can_read_material_object"("object_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."check_hidden_material"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  if not exists (
    select 1
    from public.materials mt
    join public.modules mo on mo.id = mt.module_id
    join public.editions ed on ed.course_id = mo.course_id
    where mt.id = new.material_id and ed.id = new.edition_id and mt.edition_id is null
  ) then
    raise exception 'only a material of the same course, shown in every edition, can be hidden'
      using errcode = '23514';
  end if;
  return new;
end;
$$;


ALTER FUNCTION "private"."check_hidden_material"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."check_material_edition"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  if new.edition_id is not null and not exists (
    select 1
    from public.modules mo
    join public.editions ed on ed.course_id = mo.course_id
    where mo.id = new.module_id and ed.id = new.edition_id
  ) then
    raise exception 'the edition belongs to another course' using errcode = '23514';
  end if;
  return new;
end;
$$;


ALTER FUNCTION "private"."check_material_edition"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."clear_hidden_of_edition_material"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  delete from public.edition_hidden_materials h where h.material_id = new.id;
  return null;
end;
$$;


ALTER FUNCTION "private"."clear_hidden_of_edition_material"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."consulted_course_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select cc.course_id
  from public.course_consultants cc
  join public.profiles p on p.id = cc.user_id
  where cc.user_id = (select auth.uid())
    and p.role = 'consultant';
$$;


ALTER FUNCTION "private"."consulted_course_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."consulted_edition_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select ed.id
  from public.editions ed
  where ed.course_id in (select private.consulted_course_ids());
$$;


ALTER FUNCTION "private"."consulted_edition_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."consulted_material_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select mt.id
  from public.materials mt
  join public.modules mo on mo.id = mt.module_id
  where mo.course_id in (select private.consulted_course_ids());
$$;


ALTER FUNCTION "private"."consulted_material_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."consulted_module_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select mo.id
  from public.modules mo
  where mo.course_id in (select private.consulted_course_ids());
$$;


ALTER FUNCTION "private"."consulted_module_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."consults_object"("object_name" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select split_part(object_name, '/', 1)
    in (select c::text from private.consulted_course_ids() as c);
$$;


ALTER FUNCTION "private"."consults_object"("object_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."conversation_thread"("target_conversation_id" "uuid") RETURNS TABLE("id" "uuid", "from_trainer" boolean, "author_id" "uuid", "author_name" "text", "body" "text", "created_at" timestamp with time zone)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select m.id, m.from_trainer, m.author_id, coalesce(p.full_name, ''), m.body, m.created_at
  from public.conversations c
  join public.conversation_messages m on m.conversation_id = c.id
  left join public.profiles p on p.id = m.author_id
  where c.id = target_conversation_id
    and (c.learner_id = (select auth.uid())
      or c.course_id in (select private.managed_course_ids()))
  order by m.created_at, m.id;
$$;


ALTER FUNCTION "private"."conversation_thread"("target_conversation_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."course_progress"("target_course_id" "uuid") RETURNS TABLE("user_id" "uuid", "edition_id" "uuid", "total_materials" integer, "done_materials" integer, "last_activity_at" timestamp with time zone)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."course_progress"("target_course_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."course_registrations_taken"("p_course_id" "uuid") RETURNS integer
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select count(*)::integer
  from public.info_requests r
  where r.course_id = p_course_id
    and r.kind = 'registration'
    and r.status <> 'archived';
$$;


ALTER FUNCTION "private"."course_registrations_taken"("p_course_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."course_trainer_names"("target_course_id" "uuid") RETURNS TABLE("user_id" "uuid", "full_name" "text")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."course_trainer_names"("target_course_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."courses_set_fully_booked"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  new.is_fully_booked := new.max_registrations is not null
    and private.course_registrations_taken(new.id) >= new.max_registrations;
  return new;
end;
$$;


ALTER FUNCTION "private"."courses_set_fully_booked"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."create_default_edition"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  insert into public.editions (course_id, name_pt, name_en, is_default)
  values (new.id, 'Edição geral', 'General edition', true);
  return null;
end;
$$;


ALTER FUNCTION "private"."create_default_edition"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."data_kept_until"("target_user" "uuid") RETURNS "date"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select (
    coalesce(
      private.last_training_day(target_user),
      (
        select (coalesce(p.unenrolled_at, p.created_at) at time zone 'Europe/Lisbon')::date
        from public.profiles p
        where p.id = target_user
          and p.role = 'learner'
          and not exists (select 1 from public.enrollments e where e.user_id = p.id)
      )
    ) + interval '1 year'
  )::date;
$$;


ALTER FUNCTION "private"."data_kept_until"("target_user" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."enqueue_storage_deletion"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  if old.storage_path is not null
     and (tg_op = 'DELETE' or new.storage_path is distinct from old.storage_path) then
    insert into public.storage_deletions (bucket_id, object_path)
    values ('course-materials', old.storage_path);
  end if;
  if old.storage_path_en is not null
     and (tg_op = 'DELETE' or new.storage_path_en is distinct from old.storage_path_en) then
    insert into public.storage_deletions (bucket_id, object_path)
    values ('course-materials', old.storage_path_en);
  end if;
  return null;
end;
$$;


ALTER FUNCTION "private"."enqueue_storage_deletion"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."enrolled_course_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select e.course_id
  from public.enrollments e
  where e.user_id = (select auth.uid())
    and private.has_open_access(e.user_id);
$$;


ALTER FUNCTION "private"."enrolled_course_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."enrollment_default_edition"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  if new.edition_id is null then
    new.edition_id := (
      select ed.id
      from public.editions ed
      where ed.course_id = new.course_id
      order by ed.is_default desc, ed.created_at, ed.id
      limit 1
    );
  end if;
  return new;
end;
$$;


ALTER FUNCTION "private"."enrollment_default_edition"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."enrollment_of_consultant"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."enrollment_of_consultant"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."enrollment_of_trainer"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."enrollment_of_trainer"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."guard_last_edition"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  if not exists (select 1 from public.courses c where c.id = old.course_id) then
    return old;
  end if;
  -- One at a time per course, so the last two editions cannot be deleted at the same moment.
  perform pg_advisory_xact_lock(
    hashtextextended('private.guard_last_edition:' || old.course_id::text, 0)
  );
  if not exists (
    select 1
    from public.editions ed
    where ed.course_id = old.course_id and ed.id <> old.id
  ) then
    raise exception 'a course keeps at least one edition'
      using errcode = 'P0001', hint = 'last_edition';
  end if;
  return old;
end;
$$;


ALTER FUNCTION "private"."guard_last_edition"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."guard_last_trainer"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."guard_last_trainer"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  -- The role is never read from user metadata, which users can edit themselves.
  insert into public.profiles (id, email, email_confirmed_at, full_name, locale)
  values (
    new.id,
    coalesce(new.email, ''),
    new.email_confirmed_at,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), ''),
    case
      when new.raw_user_meta_data ->> 'locale' in ('pt', 'en')
        then new.raw_user_meta_data ->> 'locale'
      else 'pt'
    end
  );
  return new;
end;
$$;


ALTER FUNCTION "private"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."handle_user_updated"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  update public.profiles p
  set email = coalesce(new.email, ''),
      email_confirmed_at = new.email_confirmed_at
  where p.id = new.id
    and (p.email is distinct from coalesce(new.email, '')
      or p.email_confirmed_at is distinct from new.email_confirmed_at);
  return new;
end;
$$;


ALTER FUNCTION "private"."handle_user_updated"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."has_open_access"("target_user" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select coalesce(private.access_ends_on(target_user) >= private.site_today(), true);
$$;


ALTER FUNCTION "private"."has_open_access"("target_user" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."info_requests_refresh_fully_booked"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_course_ids uuid[] := '{}';
begin
  if tg_op in ('UPDATE', 'DELETE') and old.kind = 'registration' and old.course_id is not null then
    v_course_ids := v_course_ids || old.course_id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') and new.kind = 'registration' and new.course_id is not null then
    v_course_ids := v_course_ids || new.course_id;
  end if;

  update public.courses c
  set is_fully_booked = not c.is_fully_booked
  where c.id = any (v_course_ids)
    and c.is_fully_booked is distinct from (
      c.max_registrations is not null
      and private.course_registrations_taken(c.id) >= c.max_registrations
    );
  return null;
end;
$$;


ALTER FUNCTION "private"."info_requests_refresh_fully_booked"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_global_trainer"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'trainer'
      and p.trainer_scope = 'global'
  );
$$;


ALTER FUNCTION "private"."is_global_trainer"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."is_trainer"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'trainer'
  );
$$;


ALTER FUNCTION "private"."is_trainer"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."last_training_day"("target_user" "uuid") RETURNS "date"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select max(coalesce(ed.ends_on, ed.starts_on, c.starts_on))
  from public.enrollments e
  join public.editions ed on ed.id = e.edition_id
  join public.courses c on c.id = e.course_id
  where e.user_id = target_user
    and not exists (
      select 1 from public.profiles p where p.id = target_user and p.role = 'trainer'
    );
$$;


ALTER FUNCTION "private"."last_training_day"("target_user" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."learner_access"("target_user" "uuid") RETURNS TABLE("ends_on" "date", "is_open" boolean, "kept_until" "date")
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select
    private.access_ends_on(target_user),
    private.has_open_access(target_user),
    private.data_kept_until(target_user)
  where target_user = (select auth.uid()) or (select private.is_trainer());
$$;


ALTER FUNCTION "private"."learner_access"("target_user" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."learner_progress"("target_course_id" "uuid", "target_user_id" "uuid") RETURNS TABLE("material_id" "uuid", "opened_at" timestamp with time zone, "last_opened_at" timestamp with time zone, "completed_at" timestamp with time zone)
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select em.material_id, p.opened_at, p.last_opened_at, p.completed_at
  from public.enrollments e
  join private.edition_materials em on em.edition_id = e.edition_id
  left join public.material_progress p
    on p.user_id = e.user_id and p.material_id = em.material_id
  where e.course_id = target_course_id
    and e.user_id = target_user_id
    and private.manages_course(target_course_id);
$$;


ALTER FUNCTION "private"."learner_progress"("target_course_id" "uuid", "target_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."leave_course_feedback"("target_course_id" "uuid", "message" "text", "target_material_id" "uuid" DEFAULT NULL::"uuid") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."leave_course_feedback"("target_course_id" "uuid", "message" "text", "target_material_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."managed_course_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."managed_course_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."managed_edition_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select ed.id
  from public.editions ed
  where ed.course_id in (select private.managed_course_ids());
$$;


ALTER FUNCTION "private"."managed_edition_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."managed_material_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select mt.id
  from public.materials mt
  join public.modules mo on mo.id = mt.module_id
  where mo.course_id in (select private.managed_course_ids());
$$;


ALTER FUNCTION "private"."managed_material_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."managed_module_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select mo.id
  from public.modules mo
  where mo.course_id in (select private.managed_course_ids());
$$;


ALTER FUNCTION "private"."managed_module_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."manages_course"("target_course_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select target_course_id in (select private.managed_course_ids());
$$;


ALTER FUNCTION "private"."manages_course"("target_course_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."manages_object"("object_name" "text") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select split_part(object_name, '/', 1)
    in (select m::text from private.managed_course_ids() as m);
$$;


ALTER FUNCTION "private"."manages_object"("object_name" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."mark_conversation_answered"("target_conversation_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."mark_conversation_answered"("target_conversation_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."mark_conversation_read"("target_conversation_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  update public.conversations c
  set unread_since = null
  where c.id = target_conversation_id
    and c.learner_id = (select auth.uid())
    and c.unread_since is not null;
  return found;
end;
$$;


ALTER FUNCTION "private"."mark_conversation_read"("target_conversation_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."my_edition_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select e.edition_id
  from public.enrollments e
  join public.courses c on c.id = e.course_id
  where e.user_id = (select auth.uid())
    and c.status in ('published', 'unlisted')
    and private.has_open_access(e.user_id);
$$;


ALTER FUNCTION "private"."my_edition_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."promote_default_edition"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  update public.editions ed
  set is_default = true
  where ed.id = (
    select other.id
    from public.editions other
    where other.course_id = old.course_id
    order by other.created_at, other.id
    limit 1
  );
  return null;
end;
$$;


ALTER FUNCTION "private"."promote_default_edition"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."purge_expired_learners"() RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_ids uuid[];
  v_emails text[];
begin
  select array_agg(p.id), array_agg(lower(p.email))
  into v_ids, v_emails
  from public.profiles p
  where p.role = 'learner'
    and private.data_kept_until(p.id) < private.site_today();

  if v_ids is null then
    return 0;
  end if;

  delete from public.info_requests r where lower(r.email) = any (v_emails);
  delete from auth.users u where u.id = any (v_ids);
  return cardinality(v_ids);
end;
$$;


ALTER FUNCTION "private"."purge_expired_learners"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."record_material_open"("target_material_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_user uuid := (select auth.uid());
  v_kind public.material_kind;
begin
  if v_user is null or (select private.is_trainer()) then
    return false;
  end if;

  select lm.kind into v_kind
  from private.learner_materials lm
  where lm.user_id = v_user and lm.material_id = target_material_id;
  if not found then
    return false;
  end if;

  insert into public.material_progress as p (user_id, material_id, completed_at)
  values (v_user, target_material_id, case when v_kind = 'quiz' then null else now() end)
  on conflict (user_id, material_id) do update
    set last_opened_at = excluded.last_opened_at
    -- Reloading a page within a minute writes nothing.
    where p.last_opened_at < excluded.last_opened_at - interval '1 minute';
  return true;
end;
$$;


ALTER FUNCTION "private"."record_material_open"("target_material_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."reset_trainer_scope"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if new.role <> 'trainer' then
    new.trainer_scope := 'assigned';
  end if;
  return new;
end;
$$;


ALTER FUNCTION "private"."reset_trainer_scope"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."resolve_course_feedback"("target_feedback_id" "uuid", "resolved" boolean) RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."resolve_course_feedback"("target_feedback_id" "uuid", "resolved" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."save_quiz"("target_material_id" "uuid", "questions" "jsonb") RETURNS integer
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."save_quiz"("target_material_id" "uuid", "questions" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."send_course_message"("target_course_id" "uuid", "message" "text") RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_user uuid := (select auth.uid());
  v_body text := btrim(coalesce(message, ''), E' \t\n\r');
  v_now timestamptz := clock_timestamp();
  v_conversation uuid;
  v_message uuid;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  -- Trainers open courses to check them, not to follow them: they answer, they do not ask.
  if (select private.is_trainer()) then
    raise exception 'trainers answer conversations, they do not start them'
      using errcode = '42501';
  end if;
  -- The same rule as opening the course. One answer for "does not exist" and "not yours".
  if target_course_id is null
     or target_course_id not in (select private.accessible_course_ids()) then
    raise exception 'course not found' using errcode = 'P0002';
  end if;
  if v_body = '' or char_length(v_body) > 4000 then
    raise exception 'a message has between 1 and 4000 characters' using errcode = '23514';
  end if;

  insert into public.conversations as c
    (course_id, learner_id, created_at, last_message_at, unanswered_since)
  values (target_course_id, v_user, v_now, v_now, v_now)
  on conflict (course_id, learner_id) do update
    set last_message_at = excluded.last_message_at,
        -- Waiting since the first message nobody answered, not since the latest.
        unanswered_since = coalesce(c.unanswered_since, excluded.unanswered_since),
        -- Whoever writes has seen what was there.
        unread_since = null
  returning c.id into v_conversation;

  insert into public.conversation_messages
    (conversation_id, author_id, from_trainer, body, created_at)
  values (v_conversation, v_user, false, v_body, v_now)
  returning id into v_message;

  return v_message;
end;
$$;


ALTER FUNCTION "private"."send_course_message"("target_course_id" "uuid", "message" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."set_trainer_scope"("target" "uuid", "new_scope" "public"."trainer_scope") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."set_trainer_scope"("target" "uuid", "new_scope" "public"."trainer_scope") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."set_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  new.updated_at := now();
  return new;
end;
$$;


ALTER FUNCTION "private"."set_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."set_user_role"("target" "uuid", "new_role" "public"."user_role") RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."set_user_role"("target" "uuid", "new_role" "public"."user_role") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."site_today"() RETURNS "date"
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select (now() at time zone 'Europe/Lisbon')::date;
$$;


ALTER FUNCTION "private"."site_today"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."stamp_published_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;


ALTER FUNCTION "private"."stamp_published_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."submit_quiz"("target_material_id" "uuid", "answers" "jsonb") RETURNS "jsonb"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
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


ALTER FUNCTION "private"."submit_quiz"("target_material_id" "uuid", "answers" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."sync_profile_to_auth"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  update auth.users u
  set raw_user_meta_data =
    coalesce(u.raw_user_meta_data, '{}'::jsonb)
    || jsonb_build_object('locale', new.locale, 'full_name', new.full_name)
  where u.id = new.id;
  return null;
end;
$$;


ALTER FUNCTION "private"."sync_profile_to_auth"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."track_demotion"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  if old.role <> 'learner' and new.role = 'learner'
     and not exists (select 1 from public.enrollments e where e.user_id = new.id) then
    new.unenrolled_at := now();
  end if;
  return new;
end;
$$;


ALTER FUNCTION "private"."track_demotion"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."track_unenrolment"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
begin
  if tg_op = 'INSERT' then
    update public.profiles p
    set unenrolled_at = null
    where p.id = new.user_id and p.unenrolled_at is not null;
    return null;
  end if;

  -- (When the profile itself is being deleted, there is no row left to update.)
  update public.profiles p
  set unenrolled_at = now()
  where p.id = old.user_id
    and not exists (select 1 from public.enrollments e where e.user_id = old.user_id);
  return null;
end;
$$;


ALTER FUNCTION "private"."track_unenrolment"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "private"."visible_material_ids"() RETURNS SETOF "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
  select lm.material_id
  from private.learner_materials lm
  where lm.user_id = (select auth.uid());
$$;


ALTER FUNCTION "private"."visible_material_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."add_course_registration"("p_course_id" "uuid", "p_name" "text", "p_email" "text", "p_birth_date" "date", "p_phone" "text", "p_school" "text", "p_locale" "text") RETURNS "text"
    LANGUAGE "plpgsql"
    SET "search_path" TO ''
    AS $$
declare
  v_max integer;
begin
  select c.max_registrations into v_max
  from public.courses c
  where c.id = p_course_id and c.status = 'published'
  for update;
  if not found then
    return 'closed';
  end if;

  if v_max is not null and private.course_registrations_taken(p_course_id) >= v_max then
    return 'full';
  end if;

  insert into public.info_requests
    (kind, course_id, name, email, birth_date, phone, organisation, locale)
  values (
    'registration',
    p_course_id,
    btrim(p_name),
    lower(btrim(p_email)),
    p_birth_date,
    btrim(p_phone),
    nullif(btrim(coalesce(p_school, '')), ''),
    p_locale
  );
  return 'stored';
end;
$$;


ALTER FUNCTION "public"."add_course_registration"("p_course_id" "uuid", "p_name" "text", "p_email" "text", "p_birth_date" "date", "p_phone" "text", "p_school" "text", "p_locale" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."answer_conversation"("target_conversation_id" "uuid", "message" "text") RETURNS "uuid"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  select private.answer_conversation(target_conversation_id, message);
$$;


ALTER FUNCTION "public"."answer_conversation"("target_conversation_id" "uuid", "message" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."conversation_thread"("target_conversation_id" "uuid") RETURNS TABLE("id" "uuid", "from_trainer" boolean, "author_id" "uuid", "author_name" "text", "body" "text", "created_at" timestamp with time zone)
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select * from private.conversation_thread(target_conversation_id);
$$;


ALTER FUNCTION "public"."conversation_thread"("target_conversation_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."course_progress"("target_course_id" "uuid") RETURNS TABLE("user_id" "uuid", "edition_id" "uuid", "total_materials" integer, "done_materials" integer, "last_activity_at" timestamp with time zone)
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select * from private.course_progress(target_course_id);
$$;


ALTER FUNCTION "public"."course_progress"("target_course_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."course_trainer_names"("target_course_id" "uuid") RETURNS TABLE("user_id" "uuid", "full_name" "text")
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select * from private.course_trainer_names(target_course_id);
$$;


ALTER FUNCTION "public"."course_trainer_names"("target_course_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."learner_access"("target_user" "uuid") RETURNS TABLE("ends_on" "date", "is_open" boolean, "kept_until" "date")
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select * from private.learner_access(target_user);
$$;


ALTER FUNCTION "public"."learner_access"("target_user" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."learner_progress"("target_course_id" "uuid", "target_user_id" "uuid") RETURNS TABLE("material_id" "uuid", "opened_at" timestamp with time zone, "last_opened_at" timestamp with time zone, "completed_at" timestamp with time zone)
    LANGUAGE "sql" STABLE
    SET "search_path" TO ''
    AS $$
  select * from private.learner_progress(target_course_id, target_user_id);
$$;


ALTER FUNCTION "public"."learner_progress"("target_course_id" "uuid", "target_user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."leave_course_feedback"("target_course_id" "uuid", "message" "text", "target_material_id" "uuid" DEFAULT NULL::"uuid") RETURNS "uuid"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  select private.leave_course_feedback(target_course_id, message, target_material_id);
$$;


ALTER FUNCTION "public"."leave_course_feedback"("target_course_id" "uuid", "message" "text", "target_material_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mark_conversation_answered"("target_conversation_id" "uuid") RETURNS boolean
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  select private.mark_conversation_answered(target_conversation_id);
$$;


ALTER FUNCTION "public"."mark_conversation_answered"("target_conversation_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."mark_conversation_read"("target_conversation_id" "uuid") RETURNS boolean
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  select private.mark_conversation_read(target_conversation_id);
$$;


ALTER FUNCTION "public"."mark_conversation_read"("target_conversation_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."record_material_open"("target_material_id" "uuid") RETURNS boolean
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  select private.record_material_open(target_material_id);
$$;


ALTER FUNCTION "public"."record_material_open"("target_material_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reorder_areas"("ordered_ids" "uuid"[]) RETURNS "void"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  update public.areas a
  set sort_order = (t.position * 10)::integer
  from unnest(ordered_ids) with ordinality as t (id, position)
  where a.id = t.id;
$$;


ALTER FUNCTION "public"."reorder_areas"("ordered_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reorder_courses"("ordered_ids" "uuid"[]) RETURNS "void"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  update public.courses c
  set sort_order = (t.position * 10)::integer
  from unnest(ordered_ids) with ordinality as t (id, position)
  where c.id = t.id;
$$;


ALTER FUNCTION "public"."reorder_courses"("ordered_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reorder_levels"("ordered_ids" "uuid"[]) RETURNS "void"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  update public.levels l
  set sort_order = (t.position * 10)::integer
  from unnest(ordered_ids) with ordinality as t (id, position)
  where l.id = t.id;
$$;


ALTER FUNCTION "public"."reorder_levels"("ordered_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reorder_materials"("target_module_id" "uuid", "ordered_ids" "uuid"[]) RETURNS "void"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  update public.materials mt
  set sort_order = (t.position * 10)::integer
  from unnest(ordered_ids) with ordinality as t (id, position)
  where mt.id = t.id
    and mt.module_id = target_module_id;
$$;


ALTER FUNCTION "public"."reorder_materials"("target_module_id" "uuid", "ordered_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."reorder_modules"("target_course_id" "uuid", "ordered_ids" "uuid"[]) RETURNS "void"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  update public.modules m
  set sort_order = (t.position * 10)::integer
  from unnest(ordered_ids) with ordinality as t (id, position)
  where m.id = t.id
    and m.course_id = target_course_id;
$$;


ALTER FUNCTION "public"."reorder_modules"("target_course_id" "uuid", "ordered_ids" "uuid"[]) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."resolve_course_feedback"("target_feedback_id" "uuid", "resolved" boolean) RETURNS boolean
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  select private.resolve_course_feedback(target_feedback_id, resolved);
$$;


ALTER FUNCTION "public"."resolve_course_feedback"("target_feedback_id" "uuid", "resolved" boolean) OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."save_quiz"("target_material_id" "uuid", "questions" "jsonb") RETURNS integer
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  select private.save_quiz(target_material_id, questions);
$$;


ALTER FUNCTION "public"."save_quiz"("target_material_id" "uuid", "questions" "jsonb") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."send_course_message"("target_course_id" "uuid", "message" "text") RETURNS "uuid"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  select private.send_course_message(target_course_id, message);
$$;


ALTER FUNCTION "public"."send_course_message"("target_course_id" "uuid", "message" "text") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_default_edition"("target_edition_id" "uuid") RETURNS "void"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  update public.editions ed
  set is_default = false
  where ed.is_default
    and ed.id <> target_edition_id
    and ed.course_id = (select t.course_id from public.editions t where t.id = target_edition_id);
  update public.editions ed
  set is_default = true
  where ed.id = target_edition_id and not ed.is_default;
$$;


ALTER FUNCTION "public"."set_default_edition"("target_edition_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_trainer_scope"("target" "uuid", "new_scope" "public"."trainer_scope") RETURNS "void"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  select private.set_trainer_scope(target, new_scope);
$$;


ALTER FUNCTION "public"."set_trainer_scope"("target" "uuid", "new_scope" "public"."trainer_scope") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."set_user_role"("target" "uuid", "new_role" "public"."user_role") RETURNS "void"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  select private.set_user_role(target, new_role);
$$;


ALTER FUNCTION "public"."set_user_role"("target" "uuid", "new_role" "public"."user_role") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."submit_quiz"("target_material_id" "uuid", "answers" "jsonb") RETURNS "jsonb"
    LANGUAGE "sql"
    SET "search_path" TO ''
    AS $$
  select private.submit_quiz(target_material_id, answers);
$$;


ALTER FUNCTION "public"."submit_quiz"("target_material_id" "uuid", "answers" "jsonb") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."edition_hidden_materials" (
    "edition_id" "uuid" NOT NULL,
    "material_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."edition_hidden_materials" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."editions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "course_id" "uuid" NOT NULL,
    "name_pt" "text" NOT NULL,
    "name_en" "text" NOT NULL,
    "starts_on" "date",
    "ends_on" "date",
    "is_listed" boolean DEFAULT false NOT NULL,
    "is_default" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "editions_dates_in_order" CHECK ((("ends_on" IS NULL) OR (("starts_on" IS NOT NULL) AND ("ends_on" >= "starts_on")))),
    CONSTRAINT "editions_listed_needs_start" CHECK (((NOT "is_listed") OR ("starts_on" IS NOT NULL))),
    CONSTRAINT "editions_name_en_check" CHECK (("btrim"("name_en") <> ''::"text")),
    CONSTRAINT "editions_name_pt_check" CHECK (("btrim"("name_pt") <> ''::"text"))
);


ALTER TABLE "public"."editions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."materials" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "module_id" "uuid" NOT NULL,
    "kind" "public"."material_kind" NOT NULL,
    "title_pt" "text",
    "title_en" "text",
    "description_pt" "text",
    "description_en" "text",
    "is_published" boolean DEFAULT false NOT NULL,
    "url" "text",
    "body_pt" "text",
    "body_en" "text",
    "storage_path" "text",
    "file_name" "text",
    "mime_type" "text",
    "size_bytes" bigint,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "edition_id" "uuid",
    "url_en" "text",
    "storage_path_en" "text",
    "file_name_en" "text",
    "mime_type_en" "text",
    "size_bytes_en" bigint,
    "trainer_only" boolean DEFAULT false NOT NULL,
    CONSTRAINT "materials_embed_host" CHECK ((("kind" <> 'embed'::"public"."material_kind") OR ((("url" IS NULL) OR ("url" ~* '^https://(docs|drive)\.google\.com/'::"text")) AND (("url_en" IS NULL) OR ("url_en" ~* '^https://(docs|drive)\.google\.com/'::"text"))))),
    CONSTRAINT "materials_payload_matches_kind" CHECK (((("kind" = 'file'::"public"."material_kind") AND (("storage_path" IS NOT NULL) OR ("storage_path_en" IS NOT NULL)) AND (("storage_path" IS NULL) = ("file_name" IS NULL)) AND (("storage_path_en" IS NULL) = ("file_name_en" IS NULL)) AND ("url" IS NULL) AND ("url_en" IS NULL) AND ("body_pt" IS NULL) AND ("body_en" IS NULL)) OR (("kind" = ANY (ARRAY['video'::"public"."material_kind", 'embed'::"public"."material_kind", 'link'::"public"."material_kind"])) AND (("url" IS NOT NULL) OR ("url_en" IS NOT NULL)) AND ("storage_path" IS NULL) AND ("file_name" IS NULL) AND ("storage_path_en" IS NULL) AND ("file_name_en" IS NULL) AND ("body_pt" IS NULL) AND ("body_en" IS NULL)) OR (("kind" = 'page'::"public"."material_kind") AND (COALESCE(NULLIF("btrim"("body_pt"), ''::"text"), NULLIF("btrim"("body_en"), ''::"text")) IS NOT NULL) AND ("url" IS NULL) AND ("url_en" IS NULL) AND ("storage_path" IS NULL) AND ("file_name" IS NULL) AND ("storage_path_en" IS NULL) AND ("file_name_en" IS NULL)) OR (("kind" = 'quiz'::"public"."material_kind") AND ("url" IS NULL) AND ("url_en" IS NULL) AND ("storage_path" IS NULL) AND ("file_name" IS NULL) AND ("storage_path_en" IS NULL) AND ("file_name_en" IS NULL) AND ("body_pt" IS NULL) AND ("body_en" IS NULL)))),
    CONSTRAINT "materials_size_bytes_check" CHECK ((("size_bytes" IS NULL) OR ("size_bytes" >= 0))),
    CONSTRAINT "materials_size_bytes_en_check" CHECK ((("size_bytes_en" IS NULL) OR ("size_bytes_en" >= 0))),
    CONSTRAINT "materials_storage_paths_differ" CHECK ((("storage_path" IS NULL) OR ("storage_path_en" IS NULL) OR ("storage_path" <> "storage_path_en"))),
    CONSTRAINT "materials_title_required" CHECK ((COALESCE(NULLIF("btrim"("title_pt"), ''::"text"), NULLIF("btrim"("title_en"), ''::"text")) IS NOT NULL)),
    CONSTRAINT "materials_url_scheme" CHECK (((("url" IS NULL) OR ("url" ~ '^https?://[^[:space:]]+$'::"text")) AND (("url_en" IS NULL) OR ("url_en" ~ '^https?://[^[:space:]]+$'::"text")))),
    CONSTRAINT "materials_video_host" CHECK ((("kind" <> 'video'::"public"."material_kind") OR ((("url" IS NULL) OR ("url" ~* '^https://((www\.|m\.)?youtube\.com|youtu\.be|www\.youtube-nocookie\.com|(www\.|player\.)?vimeo\.com)/'::"text")) AND (("url_en" IS NULL) OR ("url_en" ~* '^https://((www\.|m\.)?youtube\.com|youtu\.be|www\.youtube-nocookie\.com|(www\.|player\.)?vimeo\.com)/'::"text")))))
);


ALTER TABLE "public"."materials" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."modules" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "course_id" "uuid" NOT NULL,
    "title_pt" "text",
    "title_en" "text",
    "description_pt" "text",
    "description_en" "text",
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "modules_title_required" CHECK ((COALESCE(NULLIF("btrim"("title_pt"), ''::"text"), NULLIF("btrim"("title_en"), ''::"text")) IS NOT NULL))
);


ALTER TABLE "public"."modules" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."quiz_questions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "material_id" "uuid" NOT NULL,
    "sort_order" integer NOT NULL,
    "prompt_pt" "text",
    "prompt_en" "text",
    "allows_multiple" boolean DEFAULT false NOT NULL,
    CONSTRAINT "quiz_questions_prompt_required" CHECK ((COALESCE(NULLIF("btrim"("prompt_pt"), ''::"text"), NULLIF("btrim"("prompt_en"), ''::"text")) IS NOT NULL))
);


ALTER TABLE "public"."quiz_questions" OWNER TO "postgres";


CREATE OR REPLACE VIEW "private"."edition_materials" AS
 SELECT "ed"."id" AS "edition_id",
    "ed"."course_id",
    "mo"."id" AS "module_id",
    "mt"."id" AS "material_id",
    "mt"."kind",
    "mt"."storage_path",
    "mt"."storage_path_en"
   FROM (("public"."editions" "ed"
     JOIN "public"."modules" "mo" ON (("mo"."course_id" = "ed"."course_id")))
     JOIN "public"."materials" "mt" ON (("mt"."module_id" = "mo"."id")))
  WHERE ("mt"."is_published" AND (NOT "mt"."trainer_only") AND (("mt"."edition_id" IS NULL) OR ("mt"."edition_id" = "ed"."id")) AND (NOT (EXISTS ( SELECT 1
           FROM "public"."edition_hidden_materials" "h"
          WHERE (("h"."edition_id" = "ed"."id") AND ("h"."material_id" = "mt"."id"))))) AND (("mt"."kind" <> 'quiz'::"public"."material_kind") OR (EXISTS ( SELECT 1
           FROM "public"."quiz_questions" "qq"
          WHERE ("qq"."material_id" = "mt"."id")))));


ALTER VIEW "private"."edition_materials" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."courses" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "slug" "text" NOT NULL,
    "area_id" "uuid" NOT NULL,
    "level_id" "uuid" NOT NULL,
    "status" "public"."course_status" DEFAULT 'draft'::"public"."course_status" NOT NULL,
    "title_pt" "text" NOT NULL,
    "title_en" "text" NOT NULL,
    "summary_pt" "text",
    "summary_en" "text",
    "description_pt" "text",
    "description_en" "text",
    "duration_hours" numeric(5,1),
    "sort_order" integer DEFAULT 0 NOT NULL,
    "published_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "starts_on" "date",
    "location" "text",
    "max_registrations" integer,
    "is_fully_booked" boolean DEFAULT false NOT NULL,
    "price" numeric(8,2),
    CONSTRAINT "courses_duration_hours_check" CHECK ((("duration_hours" IS NULL) OR ("duration_hours" > (0)::numeric))),
    CONSTRAINT "courses_location_check" CHECK ((("location" IS NULL) OR ("btrim"("location") <> ''::"text"))),
    CONSTRAINT "courses_max_registrations_check" CHECK ((("max_registrations" IS NULL) OR (("max_registrations" >= 1) AND ("max_registrations" <= 10000)))),
    CONSTRAINT "courses_price_check" CHECK ((("price" IS NULL) OR (("price" >= (0)::numeric) AND ("price" <= (100000)::numeric)))),
    CONSTRAINT "courses_slug_check" CHECK (("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::"text")),
    CONSTRAINT "courses_summaries_before_leaving_draft" CHECK ((("status" = 'draft'::"public"."course_status") OR ((NULLIF("btrim"("summary_pt"), ''::"text") IS NOT NULL) AND (NULLIF("btrim"("summary_en"), ''::"text") IS NOT NULL)))),
    CONSTRAINT "courses_title_en_check" CHECK (("btrim"("title_en") <> ''::"text")),
    CONSTRAINT "courses_title_pt_check" CHECK (("btrim"("title_pt") <> ''::"text"))
);


ALTER TABLE "public"."courses" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."enrollments" (
    "user_id" "uuid" NOT NULL,
    "course_id" "uuid" NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "edition_id" "uuid" NOT NULL
);


ALTER TABLE "public"."enrollments" OWNER TO "postgres";


CREATE OR REPLACE VIEW "private"."learner_materials" AS
 SELECT "e"."user_id",
    "em"."edition_id",
    "em"."course_id",
    "em"."module_id",
    "em"."material_id",
    "em"."kind",
    "em"."storage_path",
    "em"."storage_path_en"
   FROM (("public"."enrollments" "e"
     JOIN "public"."courses" "c" ON (("c"."id" = "e"."course_id")))
     JOIN "private"."edition_materials" "em" ON (("em"."edition_id" = "e"."edition_id")))
  WHERE (("c"."status" = ANY (ARRAY['published'::"public"."course_status", 'unlisted'::"public"."course_status"])) AND "private"."has_open_access"("e"."user_id"));


ALTER VIEW "private"."learner_materials" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."areas" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "slug" "text" NOT NULL,
    "name_pt" "text" NOT NULL,
    "name_en" "text" NOT NULL,
    "description_pt" "text",
    "description_en" "text",
    "color" "text" DEFAULT 'forest'::"text" NOT NULL,
    "icon" "text" DEFAULT 'shapes'::"text" NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "areas_color_check" CHECK (("color" = ANY (ARRAY['forest'::"text", 'terracotta'::"text", 'ocean'::"text", 'plum'::"text", 'ochre'::"text", 'indigo'::"text", 'rose'::"text", 'olive'::"text"]))),
    CONSTRAINT "areas_icon_check" CHECK (("icon" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::"text")),
    CONSTRAINT "areas_name_en_check" CHECK (("btrim"("name_en") <> ''::"text")),
    CONSTRAINT "areas_name_pt_check" CHECK (("btrim"("name_pt") <> ''::"text")),
    CONSTRAINT "areas_slug_check" CHECK (("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::"text"))
);


ALTER TABLE "public"."areas" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."competitors" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "provider" "text" NOT NULL,
    "title" "text" NOT NULL,
    "url" "text",
    "source" "text" DEFAULT 'page'::"text" NOT NULL,
    "checked_on" "date",
    "hours" numeric(6,1),
    "format" "text",
    "workload" "text",
    "schedule" "text",
    "price" "text",
    "funding" "text",
    "certification" "text",
    "audience" "text",
    "topics" "text",
    "approach" "text",
    "assessment" "text",
    "next_edition" "text",
    "covers_data_protection" "text",
    "covers_ai_act" "text",
    "covers_medical_devices" "text",
    "covers_patient_communication" "text",
    "covers_hands_on_prompting" "text",
    "covers_workflow" "text",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "sector" "text" NOT NULL,
    "delivery" "text",
    "location" "text",
    CONSTRAINT "competitors_approach_check" CHECK ((("approach" IS NULL) OR ("char_length"("approach") <= 2000))),
    CONSTRAINT "competitors_assessment_check" CHECK ((("assessment" IS NULL) OR ("char_length"("assessment") <= 2000))),
    CONSTRAINT "competitors_audience_check" CHECK ((("audience" IS NULL) OR ("char_length"("audience") <= 2000))),
    CONSTRAINT "competitors_certification_check" CHECK ((("certification" IS NULL) OR ("char_length"("certification") <= 2000))),
    CONSTRAINT "competitors_covers_ai_act_check" CHECK (("covers_ai_act" = ANY (ARRAY['yes'::"text", 'partial'::"text", 'no'::"text"]))),
    CONSTRAINT "competitors_covers_data_protection_check" CHECK (("covers_data_protection" = ANY (ARRAY['yes'::"text", 'partial'::"text", 'no'::"text"]))),
    CONSTRAINT "competitors_covers_hands_on_prompting_check" CHECK (("covers_hands_on_prompting" = ANY (ARRAY['yes'::"text", 'partial'::"text", 'no'::"text"]))),
    CONSTRAINT "competitors_covers_medical_devices_check" CHECK (("covers_medical_devices" = ANY (ARRAY['yes'::"text", 'partial'::"text", 'no'::"text"]))),
    CONSTRAINT "competitors_covers_patient_communication_check" CHECK (("covers_patient_communication" = ANY (ARRAY['yes'::"text", 'partial'::"text", 'no'::"text"]))),
    CONSTRAINT "competitors_covers_workflow_check" CHECK (("covers_workflow" = ANY (ARRAY['yes'::"text", 'partial'::"text", 'no'::"text"]))),
    CONSTRAINT "competitors_delivery_check" CHECK (("delivery" = ANY (ARRAY['e_learning'::"text", 'b_learning'::"text", 'in_person'::"text"]))),
    CONSTRAINT "competitors_format_check" CHECK ((("format" IS NULL) OR ("char_length"("format") <= 2000))),
    CONSTRAINT "competitors_funding_check" CHECK ((("funding" IS NULL) OR ("char_length"("funding") <= 2000))),
    CONSTRAINT "competitors_hours_check" CHECK ((("hours" IS NULL) OR ("hours" > (0)::numeric))),
    CONSTRAINT "competitors_location_check" CHECK (("char_length"("location") <= 2000)),
    CONSTRAINT "competitors_next_edition_check" CHECK ((("next_edition" IS NULL) OR ("char_length"("next_edition") <= 2000))),
    CONSTRAINT "competitors_price_check" CHECK ((("price" IS NULL) OR ("char_length"("price") <= 2000))),
    CONSTRAINT "competitors_provider_check" CHECK ((("char_length"("btrim"("provider")) >= 1) AND ("char_length"("btrim"("provider")) <= 200))),
    CONSTRAINT "competitors_schedule_check" CHECK ((("schedule" IS NULL) OR ("char_length"("schedule") <= 2000))),
    CONSTRAINT "competitors_sector_check" CHECK (("sector" = ANY (ARRAY['health'::"text", 'education'::"text", 'law'::"text", 'general'::"text"]))),
    CONSTRAINT "competitors_source_check" CHECK (("source" = ANY (ARRAY['page'::"text", 'notes'::"text"]))),
    CONSTRAINT "competitors_title_check" CHECK ((("char_length"("btrim"("title")) >= 1) AND ("char_length"("btrim"("title")) <= 300))),
    CONSTRAINT "competitors_topics_check" CHECK ((("topics" IS NULL) OR ("char_length"("topics") <= 2000))),
    CONSTRAINT "competitors_url_check" CHECK ((("url" IS NULL) OR (("char_length"("url") <= 2000) AND ("url" ~ '^https?://'::"text")))),
    CONSTRAINT "competitors_workload_check" CHECK ((("workload" IS NULL) OR ("char_length"("workload") <= 2000)))
);


ALTER TABLE "public"."competitors" OWNER TO "postgres";


COMMENT ON COLUMN "public"."competitors"."delivery" IS 'e_learning (fully online), b_learning (online and in person) or in_person; null when not stated.';



COMMENT ON COLUMN "public"."competitors"."location" IS 'Where the course is held, as the page says; "Online" for e-learning.';



CREATE TABLE IF NOT EXISTS "public"."conversation_messages" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "conversation_id" "uuid" NOT NULL,
    "author_id" "uuid",
    "from_trainer" boolean NOT NULL,
    "body" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "conversation_messages_body_length" CHECK ((("btrim"("body", ' 	
'::"text") <> ''::"text") AND ("char_length"("body") <= 4000)))
);


ALTER TABLE "public"."conversation_messages" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."conversations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "course_id" "uuid" NOT NULL,
    "learner_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_message_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "unanswered_since" timestamp with time zone,
    "unread_since" timestamp with time zone
);


ALTER TABLE "public"."conversations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."course_consultants" (
    "course_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "created_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."course_consultants" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."course_feedback" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "course_id" "uuid" NOT NULL,
    "material_id" "uuid",
    "author_id" "uuid",
    "body" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "resolved_at" timestamp with time zone,
    "resolved_by" "uuid",
    CONSTRAINT "course_feedback_body_length" CHECK ((("body" ~ '[^[:space:]]'::"text") AND ("char_length"("body") <= 4000)))
);


ALTER TABLE "public"."course_feedback" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."course_trainers" (
    "course_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_by" "uuid"
);


ALTER TABLE "public"."course_trainers" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."info_requests" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "email" "text" NOT NULL,
    "organisation" "text",
    "course_id" "uuid",
    "message" "text",
    "locale" "text" DEFAULT 'pt'::"text" NOT NULL,
    "status" "public"."request_status" DEFAULT 'new'::"public"."request_status" NOT NULL,
    "handled_by" "uuid",
    "handled_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "area_id" "uuid",
    "kind" "text" DEFAULT 'info'::"text" NOT NULL,
    "birth_date" "date",
    "phone" "text",
    CONSTRAINT "info_requests_birth_date_check" CHECK ((("birth_date" IS NULL) OR ("birth_date" >= '1900-01-01'::"date"))),
    CONSTRAINT "info_requests_email_check" CHECK ((("char_length"("email") >= 3) AND ("char_length"("email") <= 320))),
    CONSTRAINT "info_requests_kind_check" CHECK (("kind" = ANY (ARRAY['info'::"text", 'registration'::"text"]))),
    CONSTRAINT "info_requests_locale_check" CHECK (("locale" = ANY (ARRAY['pt'::"text", 'en'::"text"]))),
    CONSTRAINT "info_requests_message_check" CHECK ((("message" IS NULL) OR ("char_length"("message") <= 4000))),
    CONSTRAINT "info_requests_name_check" CHECK ((("char_length"("btrim"("name")) >= 1) AND ("char_length"("btrim"("name")) <= 200))),
    CONSTRAINT "info_requests_organisation_check" CHECK ((("organisation" IS NULL) OR ("char_length"("organisation") <= 200))),
    CONSTRAINT "info_requests_phone_check" CHECK ((("phone" IS NULL) OR (("char_length"("phone") >= 6) AND ("char_length"("phone") <= 40)))),
    CONSTRAINT "info_requests_registration_details" CHECK ((("kind" <> 'registration'::"text") OR (("birth_date" IS NOT NULL) AND ("phone" IS NOT NULL))))
);


ALTER TABLE "public"."info_requests" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."levels" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "slug" "text" NOT NULL,
    "name_pt" "text" NOT NULL,
    "name_en" "text" NOT NULL,
    "description_pt" "text",
    "description_en" "text",
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "levels_name_en_check" CHECK (("btrim"("name_en") <> ''::"text")),
    CONSTRAINT "levels_name_pt_check" CHECK (("btrim"("name_pt") <> ''::"text")),
    CONSTRAINT "levels_slug_check" CHECK (("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'::"text"))
);


ALTER TABLE "public"."levels" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."material_progress" (
    "user_id" "uuid" NOT NULL,
    "material_id" "uuid" NOT NULL,
    "opened_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "last_opened_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "completed_at" timestamp with time zone
);


ALTER TABLE "public"."material_progress" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."my_course_progress" WITH ("security_invoker"='true') AS
 SELECT "e"."course_id",
    "e"."edition_id",
    ("count"("mt"."id"))::integer AS "total_materials",
    ("count"("p"."completed_at"))::integer AS "done_materials",
    "max"("p"."last_opened_at") AS "last_activity_at"
   FROM ((("public"."enrollments" "e"
     JOIN "public"."modules" "mo" ON (("mo"."course_id" = "e"."course_id")))
     JOIN "public"."materials" "mt" ON (("mt"."module_id" = "mo"."id")))
     LEFT JOIN "public"."material_progress" "p" ON ((("p"."user_id" = "e"."user_id") AND ("p"."material_id" = "mt"."id"))))
  WHERE ("e"."user_id" = ( SELECT "auth"."uid"() AS "uid"))
  GROUP BY "e"."course_id", "e"."edition_id";


ALTER VIEW "public"."my_course_progress" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "email_confirmed_at" timestamp with time zone,
    "full_name" "text" DEFAULT ''::"text" NOT NULL,
    "role" "public"."user_role" DEFAULT 'learner'::"public"."user_role" NOT NULL,
    "locale" "text" DEFAULT 'pt'::"text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "unenrolled_at" timestamp with time zone,
    "trainer_scope" "public"."trainer_scope" DEFAULT 'assigned'::"public"."trainer_scope" NOT NULL,
    CONSTRAINT "profiles_locale_check" CHECK (("locale" = ANY (ARRAY['pt'::"text", 'en'::"text"])))
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."quiz_attempts" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "material_id" "uuid" NOT NULL,
    "edition_id" "uuid",
    "submitted_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "correct_count" integer NOT NULL,
    "question_count" integer NOT NULL,
    "detail_version" smallint DEFAULT 1 NOT NULL,
    "detail" "jsonb" NOT NULL,
    CONSTRAINT "quiz_attempts_counts" CHECK ((("question_count" > 0) AND (("correct_count" >= 0) AND ("correct_count" <= "question_count"))))
);


ALTER TABLE "public"."quiz_attempts" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."quiz_options" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "question_id" "uuid" NOT NULL,
    "sort_order" integer NOT NULL,
    "label_pt" "text",
    "label_en" "text",
    CONSTRAINT "quiz_options_label_required" CHECK ((COALESCE(NULLIF("btrim"("label_pt"), ''::"text"), NULLIF("btrim"("label_en"), ''::"text")) IS NOT NULL))
);


ALTER TABLE "public"."quiz_options" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."quiz_question_keys" (
    "question_id" "uuid" NOT NULL,
    "correct_option_ids" "uuid"[] NOT NULL,
    "explanation_pt" "text",
    "explanation_en" "text",
    CONSTRAINT "quiz_question_keys_correct_option_ids_check" CHECK (("cardinality"("correct_option_ids") >= 1))
);


ALTER TABLE "public"."quiz_question_keys" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."quiz_results" WITH ("security_invoker"='true') AS
 SELECT "material_id",
    "user_id",
    ("count"(*))::integer AS "attempt_count",
    "round"("max"((("correct_count")::numeric / ("question_count")::numeric)), 4) AS "best_score",
    "round"(("array_agg"((("correct_count")::numeric / ("question_count")::numeric) ORDER BY "submitted_at" DESC, "id" DESC))[1], 4) AS "last_score",
    "max"("submitted_at") AS "last_submitted_at"
   FROM "public"."quiz_attempts" "a"
  GROUP BY "material_id", "user_id";


ALTER VIEW "public"."quiz_results" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."storage_deletions" (
    "id" bigint NOT NULL,
    "bucket_id" "text" NOT NULL,
    "object_path" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."storage_deletions" OWNER TO "postgres";


ALTER TABLE "public"."storage_deletions" ALTER COLUMN "id" ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME "public"."storage_deletions_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);



ALTER TABLE ONLY "public"."areas"
    ADD CONSTRAINT "areas_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."areas"
    ADD CONSTRAINT "areas_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."competitors"
    ADD CONSTRAINT "competitors_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."conversation_messages"
    ADD CONSTRAINT "conversation_messages_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."conversations"
    ADD CONSTRAINT "conversations_course_learner_key" UNIQUE ("course_id", "learner_id");



ALTER TABLE ONLY "public"."conversations"
    ADD CONSTRAINT "conversations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."course_consultants"
    ADD CONSTRAINT "course_consultants_pkey" PRIMARY KEY ("course_id", "user_id");



ALTER TABLE ONLY "public"."course_feedback"
    ADD CONSTRAINT "course_feedback_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."course_trainers"
    ADD CONSTRAINT "course_trainers_pkey" PRIMARY KEY ("course_id", "user_id");



ALTER TABLE ONLY "public"."courses"
    ADD CONSTRAINT "courses_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."courses"
    ADD CONSTRAINT "courses_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."edition_hidden_materials"
    ADD CONSTRAINT "edition_hidden_materials_pkey" PRIMARY KEY ("edition_id", "material_id");



ALTER TABLE ONLY "public"."editions"
    ADD CONSTRAINT "editions_id_course_key" UNIQUE ("id", "course_id");



ALTER TABLE ONLY "public"."editions"
    ADD CONSTRAINT "editions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_pkey" PRIMARY KEY ("user_id", "course_id");



ALTER TABLE ONLY "public"."info_requests"
    ADD CONSTRAINT "info_requests_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."levels"
    ADD CONSTRAINT "levels_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."levels"
    ADD CONSTRAINT "levels_slug_key" UNIQUE ("slug");



ALTER TABLE ONLY "public"."material_progress"
    ADD CONSTRAINT "material_progress_pkey" PRIMARY KEY ("user_id", "material_id");



ALTER TABLE ONLY "public"."materials"
    ADD CONSTRAINT "materials_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."modules"
    ADD CONSTRAINT "modules_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."quiz_attempts"
    ADD CONSTRAINT "quiz_attempts_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."quiz_options"
    ADD CONSTRAINT "quiz_options_order_key" UNIQUE ("question_id", "sort_order");



ALTER TABLE ONLY "public"."quiz_options"
    ADD CONSTRAINT "quiz_options_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."quiz_question_keys"
    ADD CONSTRAINT "quiz_question_keys_pkey" PRIMARY KEY ("question_id");



ALTER TABLE ONLY "public"."quiz_questions"
    ADD CONSTRAINT "quiz_questions_order_key" UNIQUE ("material_id", "sort_order");



ALTER TABLE ONLY "public"."quiz_questions"
    ADD CONSTRAINT "quiz_questions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."storage_deletions"
    ADD CONSTRAINT "storage_deletions_pkey" PRIMARY KEY ("id");



CREATE INDEX "competitors_order_idx" ON "public"."competitors" USING "btree" ("sector", "provider", "title");



CREATE INDEX "conversation_messages_author_idx" ON "public"."conversation_messages" USING "btree" ("author_id");



CREATE INDEX "conversation_messages_conversation_idx" ON "public"."conversation_messages" USING "btree" ("conversation_id", "created_at");



CREATE INDEX "conversations_learner_idx" ON "public"."conversations" USING "btree" ("learner_id");



CREATE INDEX "conversations_unanswered_idx" ON "public"."conversations" USING "btree" ("unanswered_since") WHERE ("unanswered_since" IS NOT NULL);



CREATE INDEX "course_consultants_created_by_idx" ON "public"."course_consultants" USING "btree" ("created_by");



CREATE INDEX "course_consultants_user_idx" ON "public"."course_consultants" USING "btree" ("user_id");



CREATE INDEX "course_feedback_author_idx" ON "public"."course_feedback" USING "btree" ("author_id");



CREATE INDEX "course_feedback_course_idx" ON "public"."course_feedback" USING "btree" ("course_id", "created_at");



CREATE INDEX "course_feedback_material_idx" ON "public"."course_feedback" USING "btree" ("material_id");



CREATE INDEX "course_feedback_resolved_by_idx" ON "public"."course_feedback" USING "btree" ("resolved_by");



CREATE INDEX "course_trainers_created_by_idx" ON "public"."course_trainers" USING "btree" ("created_by");



CREATE INDEX "course_trainers_user_idx" ON "public"."course_trainers" USING "btree" ("user_id");



CREATE INDEX "courses_area_idx" ON "public"."courses" USING "btree" ("area_id");



CREATE INDEX "courses_level_idx" ON "public"."courses" USING "btree" ("level_id");



CREATE INDEX "courses_status_idx" ON "public"."courses" USING "btree" ("status");



CREATE INDEX "edition_hidden_materials_material_idx" ON "public"."edition_hidden_materials" USING "btree" ("material_id");



CREATE INDEX "editions_course_idx" ON "public"."editions" USING "btree" ("course_id", "starts_on");



CREATE UNIQUE INDEX "editions_one_default_per_course" ON "public"."editions" USING "btree" ("course_id") WHERE "is_default";



CREATE INDEX "enrollments_course_idx" ON "public"."enrollments" USING "btree" ("course_id");



CREATE INDEX "enrollments_created_by_idx" ON "public"."enrollments" USING "btree" ("created_by");



CREATE INDEX "enrollments_edition_idx" ON "public"."enrollments" USING "btree" ("edition_id");



CREATE INDEX "info_requests_area_idx" ON "public"."info_requests" USING "btree" ("area_id");



CREATE INDEX "info_requests_course_idx" ON "public"."info_requests" USING "btree" ("course_id");



CREATE INDEX "info_requests_email_idx" ON "public"."info_requests" USING "btree" ("lower"("email"), "created_at" DESC);



CREATE INDEX "info_requests_handled_by_idx" ON "public"."info_requests" USING "btree" ("handled_by");



CREATE INDEX "info_requests_registrations_idx" ON "public"."info_requests" USING "btree" ("course_id", "status") WHERE ("kind" = 'registration'::"text");



CREATE INDEX "info_requests_status_idx" ON "public"."info_requests" USING "btree" ("status", "created_at" DESC);



CREATE INDEX "material_progress_material_idx" ON "public"."material_progress" USING "btree" ("material_id");



CREATE INDEX "materials_edition_idx" ON "public"."materials" USING "btree" ("edition_id") WHERE ("edition_id" IS NOT NULL);



CREATE INDEX "materials_module_idx" ON "public"."materials" USING "btree" ("module_id", "sort_order");



CREATE UNIQUE INDEX "materials_storage_path_en_key" ON "public"."materials" USING "btree" ("storage_path_en") WHERE ("storage_path_en" IS NOT NULL);



CREATE UNIQUE INDEX "materials_storage_path_key" ON "public"."materials" USING "btree" ("storage_path") WHERE ("storage_path" IS NOT NULL);



CREATE INDEX "modules_course_idx" ON "public"."modules" USING "btree" ("course_id", "sort_order");



CREATE INDEX "profiles_trainers_idx" ON "public"."profiles" USING "btree" ("id") WHERE ("role" = 'trainer'::"public"."user_role");



CREATE INDEX "quiz_attempts_edition_idx" ON "public"."quiz_attempts" USING "btree" ("edition_id");



CREATE INDEX "quiz_attempts_material_idx" ON "public"."quiz_attempts" USING "btree" ("material_id");



CREATE INDEX "quiz_attempts_user_material_idx" ON "public"."quiz_attempts" USING "btree" ("user_id", "material_id", "submitted_at" DESC);



CREATE OR REPLACE TRIGGER "areas_set_updated_at" BEFORE UPDATE ON "public"."areas" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "competitors_set_updated_at" BEFORE UPDATE ON "public"."competitors" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "courses_create_default_edition" AFTER INSERT ON "public"."courses" FOR EACH ROW EXECUTE FUNCTION "private"."create_default_edition"();



CREATE OR REPLACE TRIGGER "courses_set_fully_booked" BEFORE INSERT OR UPDATE ON "public"."courses" FOR EACH ROW EXECUTE FUNCTION "private"."courses_set_fully_booked"();



CREATE OR REPLACE TRIGGER "courses_set_updated_at" BEFORE UPDATE ON "public"."courses" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "courses_stamp_published_at" BEFORE INSERT OR UPDATE OF "status" ON "public"."courses" FOR EACH ROW EXECUTE FUNCTION "private"."stamp_published_at"();



CREATE OR REPLACE TRIGGER "edition_hidden_materials_check" BEFORE INSERT OR UPDATE ON "public"."edition_hidden_materials" FOR EACH ROW EXECUTE FUNCTION "private"."check_hidden_material"();



CREATE OR REPLACE TRIGGER "editions_guard_last" BEFORE DELETE ON "public"."editions" FOR EACH ROW EXECUTE FUNCTION "private"."guard_last_edition"();



CREATE OR REPLACE TRIGGER "editions_promote_default" AFTER DELETE ON "public"."editions" FOR EACH ROW WHEN ("old"."is_default") EXECUTE FUNCTION "private"."promote_default_edition"();



CREATE OR REPLACE TRIGGER "editions_set_updated_at" BEFORE UPDATE ON "public"."editions" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "enrollments_default_edition" BEFORE INSERT ON "public"."enrollments" FOR EACH ROW EXECUTE FUNCTION "private"."enrollment_default_edition"();



CREATE OR REPLACE TRIGGER "enrollments_of_consultant" BEFORE INSERT ON "public"."enrollments" FOR EACH ROW EXECUTE FUNCTION "private"."enrollment_of_consultant"();



CREATE OR REPLACE TRIGGER "enrollments_of_trainer" BEFORE INSERT ON "public"."enrollments" FOR EACH ROW EXECUTE FUNCTION "private"."enrollment_of_trainer"();



CREATE OR REPLACE TRIGGER "enrollments_track_unenrolment" AFTER INSERT OR DELETE ON "public"."enrollments" FOR EACH ROW EXECUTE FUNCTION "private"."track_unenrolment"();



CREATE OR REPLACE TRIGGER "info_requests_refresh_fully_booked" AFTER INSERT OR DELETE OR UPDATE OF "kind", "status", "course_id" ON "public"."info_requests" FOR EACH ROW EXECUTE FUNCTION "private"."info_requests_refresh_fully_booked"();



CREATE OR REPLACE TRIGGER "info_requests_set_updated_at" BEFORE UPDATE ON "public"."info_requests" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "levels_set_updated_at" BEFORE UPDATE ON "public"."levels" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "materials_check_edition" BEFORE INSERT OR UPDATE OF "edition_id", "module_id" ON "public"."materials" FOR EACH ROW EXECUTE FUNCTION "private"."check_material_edition"();



CREATE OR REPLACE TRIGGER "materials_clear_hidden" AFTER UPDATE OF "edition_id" ON "public"."materials" FOR EACH ROW WHEN ((("new"."edition_id" IS NOT NULL) AND ("old"."edition_id" IS DISTINCT FROM "new"."edition_id"))) EXECUTE FUNCTION "private"."clear_hidden_of_edition_material"();



CREATE OR REPLACE TRIGGER "materials_enqueue_storage_deletion" AFTER DELETE OR UPDATE OF "storage_path", "storage_path_en" ON "public"."materials" FOR EACH ROW EXECUTE FUNCTION "private"."enqueue_storage_deletion"();



CREATE OR REPLACE TRIGGER "materials_set_updated_at" BEFORE UPDATE ON "public"."materials" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "modules_set_updated_at" BEFORE UPDATE ON "public"."modules" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "profiles_guard_last_trainer" BEFORE DELETE OR UPDATE OF "role", "trainer_scope" ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "private"."guard_last_trainer"();



CREATE OR REPLACE TRIGGER "profiles_reset_trainer_scope" BEFORE UPDATE OF "role" ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "private"."reset_trainer_scope"();



CREATE OR REPLACE TRIGGER "profiles_set_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "private"."set_updated_at"();



CREATE OR REPLACE TRIGGER "profiles_sync_to_auth" AFTER UPDATE OF "locale", "full_name" ON "public"."profiles" FOR EACH ROW WHEN ((("old"."locale" IS DISTINCT FROM "new"."locale") OR ("old"."full_name" IS DISTINCT FROM "new"."full_name"))) EXECUTE FUNCTION "private"."sync_profile_to_auth"();



CREATE OR REPLACE TRIGGER "profiles_track_demotion" BEFORE UPDATE OF "role" ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "private"."track_demotion"();



ALTER TABLE ONLY "public"."conversation_messages"
    ADD CONSTRAINT "conversation_messages_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."conversation_messages"
    ADD CONSTRAINT "conversation_messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."conversations"
    ADD CONSTRAINT "conversations_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."conversations"
    ADD CONSTRAINT "conversations_learner_id_fkey" FOREIGN KEY ("learner_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."course_consultants"
    ADD CONSTRAINT "course_consultants_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."course_consultants"
    ADD CONSTRAINT "course_consultants_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."course_consultants"
    ADD CONSTRAINT "course_consultants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."course_feedback"
    ADD CONSTRAINT "course_feedback_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."course_feedback"
    ADD CONSTRAINT "course_feedback_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."course_feedback"
    ADD CONSTRAINT "course_feedback_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."course_feedback"
    ADD CONSTRAINT "course_feedback_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."course_trainers"
    ADD CONSTRAINT "course_trainers_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."course_trainers"
    ADD CONSTRAINT "course_trainers_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."course_trainers"
    ADD CONSTRAINT "course_trainers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."courses"
    ADD CONSTRAINT "courses_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "public"."areas"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."courses"
    ADD CONSTRAINT "courses_level_id_fkey" FOREIGN KEY ("level_id") REFERENCES "public"."levels"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."edition_hidden_materials"
    ADD CONSTRAINT "edition_hidden_materials_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "public"."editions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."edition_hidden_materials"
    ADD CONSTRAINT "edition_hidden_materials_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."editions"
    ADD CONSTRAINT "editions_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_edition_fkey" FOREIGN KEY ("edition_id", "course_id") REFERENCES "public"."editions"("id", "course_id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."enrollments"
    ADD CONSTRAINT "enrollments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."info_requests"
    ADD CONSTRAINT "info_requests_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "public"."areas"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."info_requests"
    ADD CONSTRAINT "info_requests_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."info_requests"
    ADD CONSTRAINT "info_requests_handled_by_fkey" FOREIGN KEY ("handled_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."material_progress"
    ADD CONSTRAINT "material_progress_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."material_progress"
    ADD CONSTRAINT "material_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."materials"
    ADD CONSTRAINT "materials_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "public"."editions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."materials"
    ADD CONSTRAINT "materials_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "public"."modules"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."modules"
    ADD CONSTRAINT "modules_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quiz_attempts"
    ADD CONSTRAINT "quiz_attempts_edition_id_fkey" FOREIGN KEY ("edition_id") REFERENCES "public"."editions"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."quiz_attempts"
    ADD CONSTRAINT "quiz_attempts_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quiz_attempts"
    ADD CONSTRAINT "quiz_attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quiz_options"
    ADD CONSTRAINT "quiz_options_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."quiz_questions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quiz_question_keys"
    ADD CONSTRAINT "quiz_question_keys_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."quiz_questions"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."quiz_questions"
    ADD CONSTRAINT "quiz_questions_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "public"."materials"("id") ON DELETE CASCADE;



ALTER TABLE "public"."areas" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "areas_delete" ON "public"."areas" FOR DELETE TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "areas_insert" ON "public"."areas" FOR INSERT TO "authenticated" WITH CHECK (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "areas_read" ON "public"."areas" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "areas_read_anon" ON "public"."areas" FOR SELECT TO "anon" USING (true);



CREATE POLICY "areas_update" ON "public"."areas" FOR UPDATE TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer")) WITH CHECK (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



ALTER TABLE "public"."competitors" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "competitors_delete" ON "public"."competitors" FOR DELETE TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "competitors_insert" ON "public"."competitors" FOR INSERT TO "authenticated" WITH CHECK (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "competitors_read" ON "public"."competitors" FOR SELECT TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "competitors_update" ON "public"."competitors" FOR UPDATE TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer")) WITH CHECK (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



ALTER TABLE "public"."conversation_messages" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "conversation_messages_read" ON "public"."conversation_messages" FOR SELECT TO "authenticated" USING (("conversation_id" IN ( SELECT "c"."id"
   FROM "public"."conversations" "c")));



ALTER TABLE "public"."conversations" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "conversations_delete" ON "public"."conversations" FOR DELETE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



CREATE POLICY "conversations_read" ON "public"."conversations" FOR SELECT TO "authenticated" USING ((("learner_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



ALTER TABLE "public"."course_consultants" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "course_consultants_delete" ON "public"."course_consultants" FOR DELETE TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "course_consultants_insert" ON "public"."course_consultants" FOR INSERT TO "authenticated" WITH CHECK (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "course_consultants_read" ON "public"."course_consultants" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



ALTER TABLE "public"."course_feedback" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "course_feedback_delete" ON "public"."course_feedback" FOR DELETE TO "authenticated" USING (((("author_id" = ( SELECT "auth"."uid"() AS "uid")) AND ("resolved_at" IS NULL)) OR ( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



CREATE POLICY "course_feedback_read" ON "public"."course_feedback" FOR SELECT TO "authenticated" USING ((("author_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



ALTER TABLE "public"."course_trainers" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "course_trainers_delete" ON "public"."course_trainers" FOR DELETE TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "course_trainers_insert" ON "public"."course_trainers" FOR INSERT TO "authenticated" WITH CHECK (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "course_trainers_read" ON "public"."course_trainers" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



ALTER TABLE "public"."courses" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "courses_delete" ON "public"."courses" FOR DELETE TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "courses_insert" ON "public"."courses" FOR INSERT TO "authenticated" WITH CHECK (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "courses_read" ON "public"."courses" FOR SELECT TO "authenticated" USING ((("status" = 'published'::"public"."course_status") OR ( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids")) OR ("id" IN ( SELECT "private"."consulted_course_ids"() AS "consulted_course_ids")) OR (("status" = 'unlisted'::"public"."course_status") AND ("id" IN ( SELECT "private"."enrolled_course_ids"() AS "enrolled_course_ids")))));



CREATE POLICY "courses_read_anon" ON "public"."courses" FOR SELECT TO "anon" USING (("status" = 'published'::"public"."course_status"));



CREATE POLICY "courses_update" ON "public"."courses" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids")))) WITH CHECK ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



ALTER TABLE "public"."edition_hidden_materials" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "edition_hidden_materials_delete" ON "public"."edition_hidden_materials" FOR DELETE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("edition_id" IN ( SELECT "private"."managed_edition_ids"() AS "managed_edition_ids"))));



CREATE POLICY "edition_hidden_materials_insert" ON "public"."edition_hidden_materials" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("edition_id" IN ( SELECT "private"."managed_edition_ids"() AS "managed_edition_ids"))));



CREATE POLICY "edition_hidden_materials_read" ON "public"."edition_hidden_materials" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("edition_id" IN ( SELECT "private"."managed_edition_ids"() AS "managed_edition_ids")) OR ("edition_id" IN ( SELECT "private"."consulted_edition_ids"() AS "consulted_edition_ids"))));



ALTER TABLE "public"."editions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "editions_delete" ON "public"."editions" FOR DELETE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



CREATE POLICY "editions_insert" ON "public"."editions" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



CREATE POLICY "editions_read" ON "public"."editions" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids")) OR ("course_id" IN ( SELECT "private"."consulted_course_ids"() AS "consulted_course_ids")) OR ("id" IN ( SELECT "private"."my_edition_ids"() AS "my_edition_ids")) OR ("is_listed" AND ("course_id" IN ( SELECT "c"."id"
   FROM "public"."courses" "c"
  WHERE ("c"."status" = 'published'::"public"."course_status"))))));



CREATE POLICY "editions_read_anon" ON "public"."editions" FOR SELECT TO "anon" USING (("is_listed" AND ("course_id" IN ( SELECT "c"."id"
   FROM "public"."courses" "c"
  WHERE ("c"."status" = 'published'::"public"."course_status")))));



CREATE POLICY "editions_update" ON "public"."editions" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids")))) WITH CHECK ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



ALTER TABLE "public"."enrollments" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "enrollments_delete" ON "public"."enrollments" FOR DELETE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



CREATE POLICY "enrollments_insert" ON "public"."enrollments" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



CREATE POLICY "enrollments_read" ON "public"."enrollments" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



CREATE POLICY "enrollments_update" ON "public"."enrollments" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids")))) WITH CHECK ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



ALTER TABLE "public"."info_requests" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "info_requests_delete" ON "public"."info_requests" FOR DELETE TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "info_requests_read" ON "public"."info_requests" FOR SELECT TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "info_requests_update" ON "public"."info_requests" FOR UPDATE TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer")) WITH CHECK (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



ALTER TABLE "public"."levels" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "levels_delete" ON "public"."levels" FOR DELETE TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "levels_insert" ON "public"."levels" FOR INSERT TO "authenticated" WITH CHECK (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



CREATE POLICY "levels_read" ON "public"."levels" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "levels_read_anon" ON "public"."levels" FOR SELECT TO "anon" USING (true);



CREATE POLICY "levels_update" ON "public"."levels" FOR UPDATE TO "authenticated" USING (( SELECT "private"."is_global_trainer"() AS "is_global_trainer")) WITH CHECK (( SELECT "private"."is_global_trainer"() AS "is_global_trainer"));



ALTER TABLE "public"."material_progress" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "material_progress_read" ON "public"."material_progress" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("material_id" IN ( SELECT "private"."managed_material_ids"() AS "managed_material_ids"))));



ALTER TABLE "public"."materials" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "materials_delete" ON "public"."materials" FOR DELETE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("module_id" IN ( SELECT "private"."managed_module_ids"() AS "managed_module_ids"))));



CREATE POLICY "materials_insert" ON "public"."materials" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("module_id" IN ( SELECT "private"."managed_module_ids"() AS "managed_module_ids"))));



CREATE POLICY "materials_read" ON "public"."materials" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("module_id" IN ( SELECT "private"."managed_module_ids"() AS "managed_module_ids")) OR ("module_id" IN ( SELECT "private"."consulted_module_ids"() AS "consulted_module_ids")) OR ("id" IN ( SELECT "private"."visible_material_ids"() AS "visible_material_ids"))));



CREATE POLICY "materials_update" ON "public"."materials" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("module_id" IN ( SELECT "private"."managed_module_ids"() AS "managed_module_ids")))) WITH CHECK ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("module_id" IN ( SELECT "private"."managed_module_ids"() AS "managed_module_ids"))));



ALTER TABLE "public"."modules" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "modules_delete" ON "public"."modules" FOR DELETE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



CREATE POLICY "modules_insert" ON "public"."modules" FOR INSERT TO "authenticated" WITH CHECK ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



CREATE POLICY "modules_read" ON "public"."modules" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids")) OR ("course_id" IN ( SELECT "private"."consulted_course_ids"() AS "consulted_course_ids")) OR ("course_id" IN ( SELECT "private"."accessible_course_ids"() AS "accessible_course_ids"))));



CREATE POLICY "modules_update" ON "public"."modules" FOR UPDATE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids")))) WITH CHECK ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("course_id" IN ( SELECT "private"."managed_course_ids"() AS "managed_course_ids"))));



ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "profiles_select" ON "public"."profiles" FOR SELECT TO "authenticated" USING ((("id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "private"."is_trainer"() AS "is_trainer")));



CREATE POLICY "profiles_update" ON "public"."profiles" FOR UPDATE TO "authenticated" USING ((("id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "private"."is_global_trainer"() AS "is_global_trainer"))) WITH CHECK ((("id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "private"."is_global_trainer"() AS "is_global_trainer")));



ALTER TABLE "public"."quiz_attempts" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "quiz_attempts_read" ON "public"."quiz_attempts" FOR SELECT TO "authenticated" USING ((("user_id" = ( SELECT "auth"."uid"() AS "uid")) OR ( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("material_id" IN ( SELECT "private"."managed_material_ids"() AS "managed_material_ids"))));



ALTER TABLE "public"."quiz_options" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "quiz_options_read" ON "public"."quiz_options" FOR SELECT TO "authenticated" USING (("question_id" IN ( SELECT "q"."id"
   FROM "public"."quiz_questions" "q")));



ALTER TABLE "public"."quiz_question_keys" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "quiz_question_keys_read" ON "public"."quiz_question_keys" FOR SELECT TO "authenticated" USING (("question_id" IN ( SELECT "q"."id"
   FROM "public"."quiz_questions" "q"
  WHERE ("q"."material_id" IN ( SELECT "private"."managed_material_ids"() AS "managed_material_ids")))));



ALTER TABLE "public"."quiz_questions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "quiz_questions_read" ON "public"."quiz_questions" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR ("material_id" IN ( SELECT "private"."managed_material_ids"() AS "managed_material_ids")) OR ("material_id" IN ( SELECT "private"."consulted_material_ids"() AS "consulted_material_ids")) OR ("material_id" IN ( SELECT "private"."visible_material_ids"() AS "visible_material_ids"))));



ALTER TABLE "public"."storage_deletions" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "storage_deletions_delete" ON "public"."storage_deletions" FOR DELETE TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR "private"."manages_object"("object_path")));



CREATE POLICY "storage_deletions_read" ON "public"."storage_deletions" FOR SELECT TO "authenticated" USING ((( SELECT "private"."is_global_trainer"() AS "is_global_trainer") OR "private"."manages_object"("object_path")));



GRANT USAGE ON SCHEMA "private" TO "authenticated";
GRANT USAGE ON SCHEMA "private" TO "service_role";



GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



REVOKE ALL ON FUNCTION "private"."access_ends_on"("target_user" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."accessible_course_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."accessible_course_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."accessible_course_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."answer_conversation"("target_conversation_id" "uuid", "message" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."answer_conversation"("target_conversation_id" "uuid", "message" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."can_read_material_object"("object_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."can_read_material_object"("object_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "private"."can_read_material_object"("object_name" "text") TO "service_role";



REVOKE ALL ON FUNCTION "private"."check_hidden_material"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."check_material_edition"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."clear_hidden_of_edition_material"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."consulted_course_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."consulted_course_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."consulted_course_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."consulted_edition_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."consulted_edition_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."consulted_edition_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."consulted_material_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."consulted_material_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."consulted_material_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."consulted_module_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."consulted_module_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."consulted_module_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."consults_object"("object_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."consults_object"("object_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "private"."consults_object"("object_name" "text") TO "service_role";



REVOKE ALL ON FUNCTION "private"."conversation_thread"("target_conversation_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."conversation_thread"("target_conversation_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."course_progress"("target_course_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."course_progress"("target_course_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."course_registrations_taken"("p_course_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."course_registrations_taken"("p_course_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "private"."course_trainer_names"("target_course_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."course_trainer_names"("target_course_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."courses_set_fully_booked"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."create_default_edition"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."data_kept_until"("target_user" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."enqueue_storage_deletion"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."enrolled_course_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."enrolled_course_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."enrolled_course_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."enrollment_default_edition"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."enrollment_of_consultant"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."enrollment_of_trainer"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."guard_last_edition"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."guard_last_trainer"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."handle_new_user"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."handle_user_updated"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."has_open_access"("target_user" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."info_requests_refresh_fully_booked"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."is_global_trainer"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_global_trainer"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."is_global_trainer"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."is_trainer"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."is_trainer"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."is_trainer"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."last_training_day"("target_user" "uuid") FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."learner_access"("target_user" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."learner_access"("target_user" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."learner_progress"("target_course_id" "uuid", "target_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."learner_progress"("target_course_id" "uuid", "target_user_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."leave_course_feedback"("target_course_id" "uuid", "message" "text", "target_material_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."leave_course_feedback"("target_course_id" "uuid", "message" "text", "target_material_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."managed_course_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."managed_course_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."managed_course_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."managed_edition_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."managed_edition_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."managed_edition_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."managed_material_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."managed_material_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."managed_material_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."managed_module_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."managed_module_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."managed_module_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."manages_course"("target_course_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."manages_course"("target_course_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "private"."manages_course"("target_course_id" "uuid") TO "service_role";



REVOKE ALL ON FUNCTION "private"."manages_object"("object_name" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."manages_object"("object_name" "text") TO "authenticated";
GRANT ALL ON FUNCTION "private"."manages_object"("object_name" "text") TO "service_role";



REVOKE ALL ON FUNCTION "private"."mark_conversation_answered"("target_conversation_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."mark_conversation_answered"("target_conversation_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."mark_conversation_read"("target_conversation_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."mark_conversation_read"("target_conversation_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."my_edition_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."my_edition_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."my_edition_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."promote_default_edition"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."purge_expired_learners"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."record_material_open"("target_material_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."record_material_open"("target_material_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."reset_trainer_scope"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."resolve_course_feedback"("target_feedback_id" "uuid", "resolved" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."resolve_course_feedback"("target_feedback_id" "uuid", "resolved" boolean) TO "authenticated";



REVOKE ALL ON FUNCTION "private"."save_quiz"("target_material_id" "uuid", "questions" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."save_quiz"("target_material_id" "uuid", "questions" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."send_course_message"("target_course_id" "uuid", "message" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."send_course_message"("target_course_id" "uuid", "message" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."set_trainer_scope"("target" "uuid", "new_scope" "public"."trainer_scope") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."set_trainer_scope"("target" "uuid", "new_scope" "public"."trainer_scope") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."set_updated_at"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."set_user_role"("target" "uuid", "new_role" "public"."user_role") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."set_user_role"("target" "uuid", "new_role" "public"."user_role") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."site_today"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."site_today"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."site_today"() TO "service_role";



REVOKE ALL ON FUNCTION "private"."stamp_published_at"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."submit_quiz"("target_material_id" "uuid", "answers" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."submit_quiz"("target_material_id" "uuid", "answers" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "private"."sync_profile_to_auth"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."track_demotion"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."track_unenrolment"() FROM PUBLIC;



REVOKE ALL ON FUNCTION "private"."visible_material_ids"() FROM PUBLIC;
GRANT ALL ON FUNCTION "private"."visible_material_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "private"."visible_material_ids"() TO "service_role";



REVOKE ALL ON FUNCTION "public"."add_course_registration"("p_course_id" "uuid", "p_name" "text", "p_email" "text", "p_birth_date" "date", "p_phone" "text", "p_school" "text", "p_locale" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."add_course_registration"("p_course_id" "uuid", "p_name" "text", "p_email" "text", "p_birth_date" "date", "p_phone" "text", "p_school" "text", "p_locale" "text") TO "service_role";



REVOKE ALL ON FUNCTION "public"."answer_conversation"("target_conversation_id" "uuid", "message" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."answer_conversation"("target_conversation_id" "uuid", "message" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."conversation_thread"("target_conversation_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."conversation_thread"("target_conversation_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."course_progress"("target_course_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."course_progress"("target_course_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."course_trainer_names"("target_course_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."course_trainer_names"("target_course_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."learner_access"("target_user" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."learner_access"("target_user" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."learner_progress"("target_course_id" "uuid", "target_user_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."learner_progress"("target_course_id" "uuid", "target_user_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."leave_course_feedback"("target_course_id" "uuid", "message" "text", "target_material_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."leave_course_feedback"("target_course_id" "uuid", "message" "text", "target_material_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."mark_conversation_answered"("target_conversation_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."mark_conversation_answered"("target_conversation_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."mark_conversation_read"("target_conversation_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."mark_conversation_read"("target_conversation_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."record_material_open"("target_material_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."record_material_open"("target_material_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."reorder_areas"("ordered_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reorder_areas"("ordered_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."reorder_courses"("ordered_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reorder_courses"("ordered_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."reorder_levels"("ordered_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reorder_levels"("ordered_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."reorder_materials"("target_module_id" "uuid", "ordered_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reorder_materials"("target_module_id" "uuid", "ordered_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."reorder_modules"("target_course_id" "uuid", "ordered_ids" "uuid"[]) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."reorder_modules"("target_course_id" "uuid", "ordered_ids" "uuid"[]) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."resolve_course_feedback"("target_feedback_id" "uuid", "resolved" boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."resolve_course_feedback"("target_feedback_id" "uuid", "resolved" boolean) TO "authenticated";



REVOKE ALL ON FUNCTION "public"."save_quiz"("target_material_id" "uuid", "questions" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."save_quiz"("target_material_id" "uuid", "questions" "jsonb") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."send_course_message"("target_course_id" "uuid", "message" "text") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."send_course_message"("target_course_id" "uuid", "message" "text") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."set_default_edition"("target_edition_id" "uuid") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_default_edition"("target_edition_id" "uuid") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."set_trainer_scope"("target" "uuid", "new_scope" "public"."trainer_scope") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_trainer_scope"("target" "uuid", "new_scope" "public"."trainer_scope") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."set_user_role"("target" "uuid", "new_role" "public"."user_role") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."set_user_role"("target" "uuid", "new_role" "public"."user_role") TO "authenticated";



REVOKE ALL ON FUNCTION "public"."submit_quiz"("target_material_id" "uuid", "answers" "jsonb") FROM PUBLIC;
GRANT ALL ON FUNCTION "public"."submit_quiz"("target_material_id" "uuid", "answers" "jsonb") TO "authenticated";



GRANT SELECT,INSERT,DELETE ON TABLE "public"."edition_hidden_materials" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."edition_hidden_materials" TO "service_role";



GRANT SELECT ON TABLE "public"."editions" TO "anon";
GRANT SELECT,INSERT,DELETE ON TABLE "public"."editions" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."editions" TO "service_role";



GRANT UPDATE("name_pt") ON TABLE "public"."editions" TO "authenticated";



GRANT UPDATE("name_en") ON TABLE "public"."editions" TO "authenticated";



GRANT UPDATE("starts_on") ON TABLE "public"."editions" TO "authenticated";



GRANT UPDATE("ends_on") ON TABLE "public"."editions" TO "authenticated";



GRANT UPDATE("is_listed") ON TABLE "public"."editions" TO "authenticated";



GRANT UPDATE("is_default") ON TABLE "public"."editions" TO "authenticated";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."materials" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."materials" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."modules" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."modules" TO "service_role";



GRANT SELECT ON TABLE "public"."quiz_questions" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."quiz_questions" TO "service_role";



GRANT SELECT ON TABLE "public"."courses" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."courses" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."courses" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."enrollments" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."enrollments" TO "service_role";



GRANT SELECT ON TABLE "public"."areas" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."areas" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."areas" TO "service_role";



GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."competitors" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."competitors" TO "service_role";



GRANT SELECT ON TABLE "public"."conversation_messages" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."conversation_messages" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."conversations" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."conversations" TO "service_role";



GRANT SELECT,INSERT,DELETE ON TABLE "public"."course_consultants" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."course_consultants" TO "service_role";



GRANT SELECT,DELETE ON TABLE "public"."course_feedback" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."course_feedback" TO "service_role";



GRANT SELECT,INSERT,DELETE ON TABLE "public"."course_trainers" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."course_trainers" TO "service_role";



GRANT SELECT,DELETE,UPDATE ON TABLE "public"."info_requests" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."info_requests" TO "service_role";



GRANT SELECT ON TABLE "public"."levels" TO "anon";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."levels" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."levels" TO "service_role";



GRANT SELECT ON TABLE "public"."material_progress" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."material_progress" TO "service_role";



GRANT SELECT ON TABLE "public"."my_course_progress" TO "authenticated";



GRANT SELECT ON TABLE "public"."profiles" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."profiles" TO "service_role";



GRANT UPDATE("full_name") ON TABLE "public"."profiles" TO "authenticated";



GRANT UPDATE("locale") ON TABLE "public"."profiles" TO "authenticated";



GRANT SELECT ON TABLE "public"."quiz_attempts" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."quiz_attempts" TO "service_role";



GRANT SELECT ON TABLE "public"."quiz_options" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."quiz_options" TO "service_role";



GRANT SELECT ON TABLE "public"."quiz_question_keys" TO "authenticated";
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE "public"."quiz_question_keys" TO "service_role";



GRANT SELECT ON TABLE "public"."quiz_results" TO "authenticated";



GRANT SELECT,DELETE ON TABLE "public"."storage_deletions" TO "authenticated";
GRANT SELECT,INSERT,DELETE ON TABLE "public"."storage_deletions" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";







