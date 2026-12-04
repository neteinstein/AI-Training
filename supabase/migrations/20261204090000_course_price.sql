-- Courses: what each one costs per person, in euros, shown on the course and registration pages.
--
-- Null means the price has not been set yet; 0 means the course is free. Every course that
-- already exists costs 80 €, the price the site gave for all courses until now: the default fills
-- them in without touching updated_at, and is dropped so a new course starts without a price.
alter table public.courses
  add column price numeric(8, 2) default 80
    check (price is null or (price >= 0 and price <= 100000));

alter table public.courses alter column price drop default;
