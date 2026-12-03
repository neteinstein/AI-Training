-- Which kind of professional a competitor course is for, so the back-office can show health,
-- education and law courses apart. Every course recorded so far is for health professionals.

alter table public.competitors
  add column sector text not null default 'health'
    check (sector in ('health', 'education', 'law', 'other'));

alter table public.competitors alter column sector drop default;

drop index public.competitors_order_idx;
create index competitors_order_idx on public.competitors (sector, provider, title);
