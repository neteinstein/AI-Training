-- Registrations for a course, and the most a course takes.
--
-- A visitor registers from a course page, with their name, date of birth, email, phone and,
-- optionally, school. A registration is a kind of information request: it reaches the same
-- back-office list, and a trainer handles it the same way (contacts the person, invites them,
-- or archives it). Visitors still never write to the table: the server stores registrations
-- with the secret key, through add_course_registration below.
--
-- A course can have a maximum number of registrations. Archived registrations do not count, so
-- archiving one gives its place back. Once the course is full, courses.is_fully_booked says so,
-- the public site shows it, and new registrations are turned away.

alter table public.courses
  add column max_registrations integer
    check (max_registrations is null or max_registrations between 1 and 10000),
  -- Kept up to date by the triggers below, never written by the app. Visitors read it with the
  -- rest of a published course; it says nothing about who registered, or how many did.
  add column is_fully_booked boolean not null default false;

alter table public.info_requests
  add column kind text not null default 'info' check (kind in ('info', 'registration')),
  add column birth_date date check (birth_date is null or birth_date >= date '1900-01-01'),
  add column phone text check (phone is null or char_length(phone) between 6 and 40),
  add constraint info_requests_registration_details
    check (kind <> 'registration' or (birth_date is not null and phone is not null));

create index info_requests_registrations_idx on public.info_requests (course_id, status)
  where kind = 'registration';

-- How many places of a course are taken: its registrations that are not archived.
create function private.course_registrations_taken(p_course_id uuid)
returns integer
language sql
stable
set search_path = ''
as $$
  select count(*)::integer
  from public.info_requests r
  where r.course_id = p_course_id
    and r.kind = 'registration'
    and r.status <> 'archived';
$$;

revoke all on function private.course_registrations_taken(uuid) from public;
grant execute on function private.course_registrations_taken(uuid) to service_role;

-- -------------------------------------------------------------------------------------------
-- courses.is_fully_booked
-- -------------------------------------------------------------------------------------------

-- Worked out again whenever a course is written, whatever the change: nobody can set it by hand.
create function private.courses_set_fully_booked()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.is_fully_booked := new.max_registrations is not null
    and private.course_registrations_taken(new.id) >= new.max_registrations;
  return new;
end;
$$;

revoke all on function private.courses_set_fully_booked() from public;

create trigger courses_set_fully_booked
  before insert or update on public.courses
  for each row execute function private.courses_set_fully_booked();

-- And when a registration comes in, changes state or course, or is deleted. The course is only
-- written when the answer changes, so its updated_at does not move with every registration.
create function private.info_requests_refresh_fully_booked()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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

revoke all on function private.info_requests_refresh_fully_booked() from public;

create trigger info_requests_refresh_fully_booked
  after insert or delete or update of kind, status, course_id on public.info_requests
  for each row execute function private.info_requests_refresh_fully_booked();

-- -------------------------------------------------------------------------------------------
-- Registering
-- -------------------------------------------------------------------------------------------

-- Stores a registration for a published course, unless it is full. The course's row is locked
-- while the places are counted, so two people cannot both take the last one. Answers 'stored',
-- 'full', or 'closed' (no published course with that id). Only the server calls it, with the
-- secret key (service_role, which Row Level Security does not restrict), after validating the
-- form and applying the rate limits.
create function public.add_course_registration(
  p_course_id uuid,
  p_name text,
  p_email text,
  p_birth_date date,
  p_phone text,
  p_school text,
  p_locale text
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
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

revoke all on function public.add_course_registration(uuid, text, text, date, text, text, text)
  from public, anon, authenticated;
grant execute on function public.add_course_registration(uuid, text, text, date, text, text, text)
  to service_role;
