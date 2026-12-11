-- =====================================================================
-- B Cube Spaces — update #1 (Dec 2026)
-- Adds: price & size RANGES, price per sq ft / sq yd / acre,
--       FLOOR PLAN images, and VIDEOS for each property.
-- Run ONCE in Supabase → SQL Editor → New query → Run. Safe to re-run.
-- =====================================================================

-- Price range ("price" stays as the starting price)
alter table public.properties add column if not exists price_max numeric;

-- Size range ("size_value" stays as the starting size, same unit)
alter table public.properties add column if not exists size_max numeric;
alter table public.properties add column if not exists size_max_sqyd numeric generated always as (
  case size_unit
    when 'sq_yd' then size_max
    when 'sq_ft' then size_max / 9
    when 'acre'  then size_max * 4840
    when 'gunta' then size_max * 121
  end
) stored;

-- Price per unit (e.g. ₹ 8,500 – 9,200 per sq ft)
alter table public.properties add column if not exists rate numeric;
alter table public.properties add column if not exists rate_max numeric;
alter table public.properties add column if not exists rate_unit text;
do $$ begin
  alter table public.properties add constraint properties_rate_unit_check
    check (rate_unit is null or rate_unit in ('sq_ft', 'sq_yd', 'acre', 'gunta'));
exception when duplicate_object then null; end $$;

-- Videos: list of { "type": "youtube" | "file" | "link", "url": "...", "storage_path": "..." }
alter table public.properties add column if not exists videos jsonb not null default '[]'::jsonb;

-- Floor plans live with the photos, marked by "kind"
alter table public.property_images add column if not exists kind text not null default 'photo';
do $$ begin
  alter table public.property_images add constraint property_images_kind_check
    check (kind in ('photo', 'floor_plan'));
exception when duplicate_object then null; end $$;

-- Make sure the website can read the new columns
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
