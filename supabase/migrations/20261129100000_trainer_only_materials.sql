-- Materials only trainers see: a teacher's guide, answer keys, notes for whoever runs the
-- session. A learner never sees one, whatever its other settings say: not in the course, not
-- through a file link, not in their progress (it is never "still to open"), not as a quiz to
-- hand in. Trainers see it everywhere, marked so it cannot be missed.
--
-- Everything a learner can reach goes through private.edition_materials (the materials of an
-- edition) and private.learner_materials built on it: the read policies of materials and
-- quizzes, the file-access rule of the bucket, progress and quiz submissions. So one more
-- condition there is the whole rule.

alter table public.materials
  add column trainer_only boolean not null default false;

-- Same columns as before; one more condition.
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
  and not mt.trainer_only
  and (mt.edition_id is null or mt.edition_id = ed.id)
  and not exists (
    select 1
    from public.edition_hidden_materials h
    where h.edition_id = ed.id and h.material_id = mt.id
  )
  and (mt.kind <> 'quiz'
    or exists (select 1 from public.quiz_questions qq where qq.material_id = mt.id));

revoke all on table private.edition_materials from public, anon, authenticated, service_role;
