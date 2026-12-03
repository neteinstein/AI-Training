-- A request can name the field it is about. The landing page's cards for fields that have no
-- course yet ("courses coming soon") let a visitor register interest in that field, so that a
-- trainer can get back to them once a course is planned.

alter table public.info_requests
  add column area_id uuid references public.areas (id) on delete set null;

create index info_requests_area_idx on public.info_requests (area_id);
