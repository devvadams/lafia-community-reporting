-- =============================================================================
-- Migration 0002: Storage Bucket Policies & PostGIS Spatial Functions
-- =============================================================================

-- Private bucket for optional report photographs (5 MB limit, image MIME types)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'report-images',
  'report-images',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Residents can upload under their own user folder: {user_id}/{filename}
create policy "Residents upload own report photos"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'report-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Owners and admins can read private report photographs via signed URLs
create policy "Owners and admins read report photos"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'report-images'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- -----------------------------------------------------------------------------
-- Spatial RPC: Advisory Duplicate Check (category, proximity, time, description)
-- Returns candidate matches WITHOUT modifying or deleting any report.
-- -----------------------------------------------------------------------------
create or replace function public.find_potential_duplicates(
  p_report_id uuid,
  p_category public.report_category,
  p_latitude double precision,
  p_longitude double precision,
  p_description text,
  p_submitted_at timestamptz,
  p_radius_meters double precision default 300,
  p_hours_window double precision default 72,
  p_similarity_threshold double precision default 0.25
)
returns table (
  matched_report_id uuid,
  distance_meters double precision,
  hours_apart double precision,
  text_similarity double precision
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id as matched_report_id,
    ST_Distance(
      rl.location,
      ST_SetSRID(ST_MakePoint(p_longitude, p_latitude), 4326)::geography
    ) as distance_meters,
    abs(extract(epoch from (p_submitted_at - r.submitted_at))) / 3600.0 as hours_apart,
    similarity(lower(r.description), lower(p_description)) as text_similarity
  from public.reports r
  join public.report_locations rl on rl.report_id = r.id
  where r.id <> p_report_id
    and r.category = p_category
    and r.review_decision <> 'rejected'
    and abs(extract(epoch from (p_submitted_at - r.submitted_at))) / 3600.0 <= p_hours_window
    and ST_DWithin(
      rl.location,
      ST_SetSRID(ST_MakePoint(p_longitude, p_latitude), 4326)::geography,
      p_radius_meters
    )
    and similarity(lower(r.description), lower(p_description)) >= p_similarity_threshold
  order by distance_meters asc
  limit 10;
$$;

-- -----------------------------------------------------------------------------
-- Spatial RPC: Eligible Map Reports (excludes resident PII / emails)
-- -----------------------------------------------------------------------------
create or replace function public.get_eligible_map_reports(
  p_category public.report_category default null,
  p_date_from timestamptz default null,
  p_date_to timestamptz default null,
  p_area_id uuid default null,
  p_include_pending boolean default false
)
returns table (
  id uuid,
  reference_code text,
  category public.report_category,
  description text,
  submitted_at timestamptz,
  review_decision public.review_decision,
  status public.report_status,
  latitude double precision,
  longitude double precision,
  within_study_boundary boolean,
  administrative_area_id uuid,
  area_name text,
  is_test_data boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    r.id,
    r.reference_code,
    r.category,
    r.description,
    r.submitted_at,
    r.review_decision,
    r.status,
    rl.latitude,
    rl.longitude,
    rl.within_study_boundary,
    rl.administrative_area_id,
    aa.name as area_name,
    r.is_test_data
  from public.reports r
  join public.report_locations rl on rl.report_id = r.id
  left join public.administrative_areas aa on aa.id = rl.administrative_area_id
  where public.is_admin()
    and (
      r.review_decision = 'valid'
      or (p_include_pending and r.review_decision = 'pending_review')
    )
    and (p_category is null or r.category = p_category)
    and (p_date_from is null or r.submitted_at >= p_date_from)
    and (p_date_to is null or r.submitted_at <= p_date_to)
    and (p_area_id is null or rl.administrative_area_id = p_area_id)
  order by r.submitted_at desc
  limit 1000;
$$;
