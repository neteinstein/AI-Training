-- A material's resource in two languages.
--
-- Titles, descriptions, pages and quizzes were already written in both languages. The resource
-- of a file, video, Google document or link was one thing with a language tag. Now each of the
-- four may have a Portuguese version (the existing columns, the default) and an English one
-- (the `_en` columns). At least one is required; a learner gets the one in the language they
-- use, and the other when theirs is missing, like every other text.
--
-- The tag `content_language` goes: where the resource is written is now where it is stored.

alter table public.materials
  add column url_en text,
  add column storage_path_en text,
  add column file_name_en text,
  add column mime_type_en text,
  add column size_bytes_en bigint check (size_bytes_en is null or size_bytes_en >= 0);

alter table public.materials
  drop constraint materials_payload_matches_kind,
  drop constraint materials_url_scheme,
  drop constraint materials_video_host,
  drop constraint materials_embed_host;

-- Resources tagged English move to the English columns. The stored file stays where it is, so
-- the trigger that queues a file for removal when its path changes must not see this.
alter table public.materials disable trigger materials_enqueue_storage_deletion;

update public.materials
set url_en = url,
    storage_path_en = storage_path,
    file_name_en = file_name,
    mime_type_en = mime_type,
    size_bytes_en = size_bytes,
    url = null,
    storage_path = null,
    file_name = null,
    mime_type = null,
    size_bytes = null
where content_language = 'en'
  and kind in ('file', 'video', 'embed', 'link');

alter table public.materials enable trigger materials_enqueue_storage_deletion;

alter table public.materials drop column content_language;

alter table public.materials
  add constraint materials_payload_matches_kind check (
    (kind = 'file'
      and (storage_path is not null or storage_path_en is not null)
      and (storage_path is null) = (file_name is null)
      and (storage_path_en is null) = (file_name_en is null)
      and url is null and url_en is null and body_pt is null and body_en is null)
    or (kind in ('video', 'embed', 'link')
      and (url is not null or url_en is not null)
      and storage_path is null and file_name is null
      and storage_path_en is null and file_name_en is null
      and body_pt is null and body_en is null)
    or (kind = 'page'
      and coalesce(nullif(btrim(body_pt), ''), nullif(btrim(body_en), '')) is not null
      and url is null and url_en is null
      and storage_path is null and file_name is null
      and storage_path_en is null and file_name_en is null)
    or (kind = 'quiz'
      and url is null and url_en is null
      and storage_path is null and file_name is null
      and storage_path_en is null and file_name_en is null
      and body_pt is null and body_en is null)
  ),
  add constraint materials_url_scheme check (
    (url is null or url ~ '^https?://[^[:space:]]+$')
    and (url_en is null or url_en ~ '^https?://[^[:space:]]+$')
  ),
  -- Frames are only ever built for these hosts. The app parses the address again and rebuilds
  -- the frame address from the video or document id; this is the database's own backstop.
  add constraint materials_video_host check (
    kind <> 'video'
    or (
      (url is null or url ~* '^https://((www\.|m\.)?youtube\.com|youtu\.be|www\.youtube-nocookie\.com|(www\.|player\.)?vimeo\.com)/')
      and (url_en is null or url_en ~* '^https://((www\.|m\.)?youtube\.com|youtu\.be|www\.youtube-nocookie\.com|(www\.|player\.)?vimeo\.com)/')
    )
  ),
  add constraint materials_embed_host check (
    kind <> 'embed'
    or (
      (url is null or url ~* '^https://(docs|drive)\.google\.com/')
      and (url_en is null or url_en ~* '^https://(docs|drive)\.google\.com/')
    )
  ),
  -- One stored object is one version of one material.
  add constraint materials_storage_paths_differ check (
    storage_path is null or storage_path_en is null or storage_path <> storage_path_en
  );

create unique index materials_storage_path_en_key
  on public.materials (storage_path_en)
  where storage_path_en is not null;

-- ---------------------------------------------------------------------------------------------
-- Stored files of both languages: who may read them, and the removal of orphaned ones
-- ---------------------------------------------------------------------------------------------
-- Same columns as before and one more at the end.
create or replace view private.edition_materials as
select
  ed.id as edition_id,
  ed.course_id,
  mo.id as module_id,
  mt.id as material_id,
  mt.kind,
  mt.storage_path,
  mt.storage_path_en
from public.editions ed
join public.modules mo on mo.course_id = ed.course_id
join public.materials mt on mt.module_id = mo.id
where mt.is_published
  and (mt.edition_id is null or mt.edition_id = ed.id)
  and not exists (
    select 1
    from public.edition_hidden_materials h
    where h.edition_id = ed.id and h.material_id = mt.id
  )
  and (mt.kind <> 'quiz'
    or exists (select 1 from public.quiz_questions qq where qq.material_id = mt.id));

create or replace view private.learner_materials as
select
  e.user_id,
  em.edition_id,
  em.course_id,
  em.module_id,
  em.material_id,
  em.kind,
  em.storage_path,
  em.storage_path_en
from public.enrollments e
join public.courses c on c.id = e.course_id
join private.edition_materials em on em.edition_id = e.edition_id
where c.status in ('published', 'unlisted')
  and private.has_open_access(e.user_id);

revoke all on table private.edition_materials, private.learner_materials
  from public, anon, authenticated, service_role;

create or replace function private.can_read_material_object(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.learner_materials lm
    where lm.user_id = (select auth.uid())
      and lm.kind = 'file'
      and (lm.storage_path = object_name or lm.storage_path_en = object_name)
  );
$$;

create or replace function private.enqueue_storage_deletion()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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

drop trigger materials_enqueue_storage_deletion on public.materials;
create trigger materials_enqueue_storage_deletion
  after delete or update of storage_path, storage_path_en on public.materials
  for each row execute function private.enqueue_storage_deletion();
