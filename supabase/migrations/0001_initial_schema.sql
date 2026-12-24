-- =============================================================================
-- Geolocation-Based Community Problem Reporting System with Hotspot Mapping
-- Lafia Metropolis, Nasarawa State, Nigeria
-- Migration 0001: Core Schema, PostGIS Spatial Tables, Constraints, and RLS
-- =============================================================================

-- Enable PostGIS and pg_trgm for spatial indexing and similarity checks
create extension if not exists postgis;
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- Controlled Enumerations (PRD Section 7.1 & 8.1)
do $$ begin
  create type public.user_role as enum ('resident', 'admin', 'system_admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_category as enum (
    'infrastructure',
    'flooding',
    'security',
    'public_health'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.review_decision as enum (
    'pending_review',
    'valid',
    'duplicate',
    'rejected'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_status as enum (
    'submitted',
    'acknowledged',
    'in_progress',
    'resolved'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.location_source as enum (
    'browser_gps',
    'manual_map'
  );
exception when duplicate_object then null; end $$;

-- -----------------------------------------------------------------------------
-- 1. Profiles (extends Supabase auth.users; role strictly server-controlled)
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  display_name text not null check (char_length(trim(display_name)) between 2 and 80),
  role public.user_role not null default 'resident',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Security helper function for RLS policies
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('admin', 'system_admin')
  );
$$;

-- Trigger: always assign 'resident' on self-registration (never trust client role)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    lower(new.email),
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1)),
    'resident'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 2. Administrative Areas (Lafia LGA / Ward boundaries when verified data exists)
-- -----------------------------------------------------------------------------
create table if not exists public.administrative_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  area_type text not null default 'ward',
  boundary_geometry geometry(MultiPolygon, 4326) not null,
  source text not null,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_areas_boundary_gist
  on public.administrative_areas using gist (boundary_geometry);

-- -----------------------------------------------------------------------------
-- 3. Reports (Review Decision and Operational Status kept strictly separate)
-- -----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  user_id uuid not null references public.profiles (id) on delete restrict,
  category public.report_category not null,
  description text not null check (char_length(trim(description)) between 15 and 1500),
  submitted_at timestamptz not null default now(),
  review_decision public.review_decision not null default 'pending_review',
  status public.report_status not null default 'submitted',
  is_test_data boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists idx_reports_user_id on public.reports (user_id);
create index if not exists idx_reports_category on public.reports (category);
create index if not exists idx_reports_review_decision on public.reports (review_decision);
create index if not exists idx_reports_status on public.reports (status);
create index if not exists idx_reports_submitted_at on public.reports (submitted_at desc);

-- -----------------------------------------------------------------------------
-- 4. Report Locations (WGS84 / SRID 4326 PostGIS point + GiST index)
-- -----------------------------------------------------------------------------
create table if not exists public.report_locations (
  report_id uuid primary key references public.reports (id) on delete cascade,
  location geography(Point, 4326) not null,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  source public.location_source not null default 'manual_map',
  accuracy_meters double precision check (accuracy_meters is null or accuracy_meters >= 0),
  within_study_boundary boolean not null default false,
  administrative_area_id uuid references public.administrative_areas (id) on delete set null,
  area_verification_note text not null default 'Unverified ward — no official ward boundary dataset loaded',
  created_at timestamptz not null default now()
);

create index if not exists idx_report_locations_gist
  on public.report_locations using gist (location);

create index if not exists idx_report_locations_area
  on public.report_locations (administrative_area_id);

-- -----------------------------------------------------------------------------
-- 5. Report Images (metadata; actual file stored in Supabase Storage)
-- -----------------------------------------------------------------------------
create table if not exists public.report_images (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  storage_path text not null,
  original_filename text not null,
  content_type text not null check (content_type in ('image/jpeg', 'image/png', 'image/webp')),
  file_size_bytes integer not null check (file_size_bytes > 0 and file_size_bytes <= 5242880),
  uploaded_at timestamptz not null default now()
);

create index if not exists idx_report_images_report_id on public.report_images (report_id);

-- -----------------------------------------------------------------------------
-- 6. Report Reviews (audit log for review decisions)
-- -----------------------------------------------------------------------------
create table if not exists public.report_reviews (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete restrict,
  decision public.review_decision not null,
  note text,
  reviewed_at timestamptz not null default now()
);

create index if not exists idx_report_reviews_report_id on public.report_reviews (report_id, reviewed_at desc);

-- -----------------------------------------------------------------------------
-- 7. Report Status History (audit log for operational status changes)
-- -----------------------------------------------------------------------------
create table if not exists public.report_status_history (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  previous_status public.report_status,
  new_status public.report_status not null,
  changed_by uuid not null references public.profiles (id) on delete restrict,
  note text,
  changed_at timestamptz not null default now()
);

create index if not exists idx_status_history_report_id on public.report_status_history (report_id, changed_at desc);

-- -----------------------------------------------------------------------------
-- 8. Advisory Duplicate Flags (never auto-delete or auto-reject)
-- -----------------------------------------------------------------------------
create table if not exists public.duplicate_flags (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  matched_report_id uuid not null references public.reports (id) on delete cascade,
  distance_meters double precision not null,
  hours_apart double precision not null,
  text_similarity double precision not null,
  reason text not null,
  created_at timestamptz not null default now(),
  constraint chk_not_self_duplicate check (report_id <> matched_report_id),
  unique (report_id, matched_report_id)
);

create index if not exists idx_duplicate_flags_report_id on public.duplicate_flags (report_id);

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.administrative_areas enable row level security;
alter table public.reports enable row level security;
alter table public.report_locations enable row level security;
alter table public.report_images enable row level security;
alter table public.report_reviews enable row level security;
alter table public.report_status_history enable row level security;
alter table public.duplicate_flags enable row level security;

-- Profiles
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

create policy "Users can update own display name only"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
  );

-- Administrative areas (readable by authenticated users; managed by admins)
create policy "Authenticated users read administrative areas"
  on public.administrative_areas for select
  to authenticated
  using (true);

create policy "Admins manage administrative areas"
  on public.administrative_areas for all
  using (public.is_admin())
  with check (public.is_admin());

-- Reports (residents read/create own; admins read/update all)
create policy "Residents view own reports, admins view all"
  on public.reports for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Authenticated residents insert own pending report"
  on public.reports for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and review_decision = 'pending_review'
    and status = 'submitted'
  );

create policy "Only admins update reports"
  on public.reports for update
  using (public.is_admin())
  with check (public.is_admin());

-- Report locations
create policy "View location for accessible reports"
  on public.report_locations for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.reports r
      where r.id = report_id and r.user_id = auth.uid()
    )
  );

create policy "Insert location for own report"
  on public.report_locations for insert
  to authenticated
  with check (
    exists (
      select 1 from public.reports r
      where r.id = report_id and r.user_id = auth.uid()
    )
  );

-- Report images
create policy "View images for accessible reports"
  on public.report_images for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.reports r
      where r.id = report_id and r.user_id = auth.uid()
    )
  );

create policy "Insert image for own report"
  on public.report_images for insert
  to authenticated
  with check (
    exists (
      select 1 from public.reports r
      where r.id = report_id and r.user_id = auth.uid()
    )
  );

-- Report reviews (admin only for write; readable by admin or report owner)
create policy "Admins manage reviews"
  on public.report_reviews for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Owners read review records"
  on public.report_reviews for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.reports r
      where r.id = report_id and r.user_id = auth.uid()
    )
  );

-- Status history
create policy "Admins insert status history"
  on public.report_status_history for insert
  with check (public.is_admin());

create policy "Read status history for accessible reports"
  on public.report_status_history for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.reports r
      where r.id = report_id and r.user_id = auth.uid()
    )
  );

-- Duplicate flags (admins only — internal review aid)
create policy "Admins manage duplicate flags"
  on public.duplicate_flags for all
  using (public.is_admin())
  with check (public.is_admin());
