-- =============================================================================
-- Migration 0003: Ward Tracking, Audit History Trigger, Secure Duplicate
-- Flagging RPC, and Updated Map Filtering (PRD Sections 6.3, 6.4, 7.4, 8, 12)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Persist controlled Lafia ward ID + source alongside optional future polygon
--    FK (`administrative_area_id`). Explicitly remains unverified until official
--    ward boundary polygons are imported (PRD FR-14 & Appendix B).
-- -----------------------------------------------------------------------------
alter table public.report_locations
  add column if not exists ward_id text,
  add column if not exists ward_source text not null default 'unassigned';

do $$ begin
  alter table public.report_locations
    add constraint chk_ward_source
    check (ward_source in ('auto_suggested', 'resident_selected', 'unassigned'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table public.report_locations
    add constraint chk_ward_id_format
    check (ward_id is null or ward_id ~ '^ward-(0[1-9]|1[0-3])$');
exception when duplicate_object then null; end $$;

create index if not exists idx_report_locations_ward_id
  on public.report_locations (ward_id);

-- -----------------------------------------------------------------------------
-- 2. Backfill any missing profiles (safety net if auth users existed before
--    trigger creation)
-- -----------------------------------------------------------------------------
insert into public.profiles (id, email, display_name, role)
select
  u.id,
  lower(u.email),
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
    split_part(u.email, '@', 1)
  ),
  'resident'
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null
  and u.email is not null
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 3. Automatically record initial 'submitted' status history on report insert
--    (Residents cannot insert directly into report_status_history under RLS.)
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_report_status_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.report_status_history (
    report_id,
    previous_status,
    new_status,
    changed_by,
    note,
    changed_at
  )
  values (
    new.id,
    null,
    new.status,
    new.user_id,
    'Report submitted by resident.',
    new.submitted_at
  );
  return new;
end;
$$;

drop trigger if exists on_report_created_status_history on public.reports;
create trigger on_report_created_status_history
  after insert on public.reports
  for each row execute function public.handle_new_report_status_history();

-- -----------------------------------------------------------------------------
-- 4. Align advisory duplicate thresholds with application logic (350 m, 72 h,
--    0.20 trigram similarity OR <= 150 m proximity) and provide a secure
--    SECURITY DEFINER writer RPC so resident submissions can record advisory
--    flags WITHOUT opening duplicate_flags INSERT/SELECT to residents.
-- -----------------------------------------------------------------------------
create or replace function public.find_potential_duplicates(
  p_report_id uuid,
  p_category public.report_category,
  p_latitude double precision,
  p_longitude double precision,
  p_description text,
  p_submitted_at timestamptz,
  p_radius_meters double precision default 350,
  p_hours_window double precision default 72,
  p_similarity_threshold double precision default 0.20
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
  where public.is_admin()
    and r.id <> p_report_id
    and r.category = p_category
    and r.review_decision <> 'rejected'
    and abs(extract(epoch from (p_submitted_at - r.submitted_at))) / 3600.0 <= p_hours_window
    and ST_DWithin(
      rl.location,
      ST_SetSRID(ST_MakePoint(p_longitude, p_latitude), 4326)::geography,
      p_radius_meters
    )
    and (
      similarity(lower(r.description), lower(p_description)) >= p_similarity_threshold
      or ST_Distance(
        rl.location,
        ST_SetSRID(ST_MakePoint(p_longitude, p_latitude), 4326)::geography
      ) <= 150
    )
  order by distance_meters asc
  limit 5;
$$;

create or replace function public.flag_potential_duplicates(
  p_report_id uuid
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_category public.report_category;
  v_description text;
  v_submitted_at timestamptz;
  v_location geography(Point, 4326);
  v_inserted integer := 0;
begin
  select r.user_id, r.category, r.description, r.submitted_at, rl.location
  into v_owner, v_category, v_description, v_submitted_at, v_location
  from public.reports r
  join public.report_locations rl on rl.report_id = r.id
  where r.id = p_report_id;

  if v_owner is null then
    return 0;
  end if;

  if auth.uid() is null or (auth.uid() <> v_owner and not public.is_admin()) then
    raise exception 'Not authorized to run duplicate check for this report.';
  end if;

  insert into public.duplicate_flags (
    report_id,
    matched_report_id,
    distance_meters,
    hours_apart,
    text_similarity,
    reason
  )
  select
    p_report_id,
    c.matched_report_id,
    round(c.distance_meters::numeric)::double precision,
    round(c.hours_apart::numeric, 1)::double precision,
    round(c.text_similarity::numeric, 2)::double precision,
    format(
      'Same category, %s m away, %s, %s%% description similarity.',
      round(c.distance_meters::numeric),
      case
        when c.hours_apart < 1 then 'within 1 hour'
        else format('%s h apart', round(c.hours_apart::numeric))
      end,
      round((c.text_similarity * 100)::numeric)
    )
  from (
    select
      r.id as matched_report_id,
      ST_Distance(rl.location, v_location) as distance_meters,
      abs(extract(epoch from (v_submitted_at - r.submitted_at))) / 3600.0 as hours_apart,
      similarity(lower(r.description), lower(v_description)) as text_similarity
    from public.reports r
    join public.report_locations rl on rl.report_id = r.id
    where r.id <> p_report_id
      and r.category = v_category
      and r.review_decision <> 'rejected'
      and abs(extract(epoch from (v_submitted_at - r.submitted_at))) / 3600.0 <= 72
      and ST_DWithin(rl.location, v_location, 350)
      and (
        similarity(lower(r.description), lower(v_description)) >= 0.20
        or ST_Distance(rl.location, v_location) <= 150
      )
    order by distance_meters asc
    limit 5
  ) c
  on conflict (report_id, matched_report_id) do nothing;

  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

revoke execute on function public.find_potential_duplicates(uuid, public.report_category, double precision, double precision, text, timestamptz, double precision, double precision, double precision) from public, anon;
grant execute on function public.find_potential_duplicates(uuid, public.report_category, double precision, double precision, text, timestamptz, double precision, double precision, double precision) to authenticated;

revoke execute on function public.flag_potential_duplicates(uuid) from public, anon;
grant execute on function public.flag_potential_duplicates(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 5. Update map RPC to support ward filtering and return ward metadata +
--    area verification note (still strictly excluding resident PII/emails).
-- -----------------------------------------------------------------------------
drop function if exists public.get_eligible_map_reports(
  public.report_category,
  timestamptz,
  timestamptz,
  uuid,
  boolean
);

create or replace function public.get_eligible_map_reports(
  p_category public.report_category default null,
  p_date_from timestamptz default null,
  p_date_to timestamptz default null,
  p_area_id uuid default null,
  p_include_pending boolean default false,
  p_ward_id text default null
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
  ward_id text,
  ward_source text,
  area_verification_note text,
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
    rl.ward_id,
    rl.ward_source,
    rl.area_verification_note,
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
    and (
      p_ward_id is null
      or (p_ward_id = 'unassigned' and rl.ward_id is null)
      or rl.ward_id = p_ward_id
    )
  order by r.submitted_at desc
  limit 1000;
$$;

revoke execute on function public.get_eligible_map_reports(public.report_category, timestamptz, timestamptz, uuid, boolean, text) from public, anon;
grant execute on function public.get_eligible_map_reports(public.report_category, timestamptz, timestamptz, uuid, boolean, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 6. Explicit least-privilege Data API grants (RLS still enforces row access).
--    Private report tables remain inaccessible to the `anon` role.
-- -----------------------------------------------------------------------------
revoke all on public.profiles, public.reports, public.report_locations, public.report_images, public.report_reviews, public.report_status_history, public.duplicate_flags, public.administrative_areas from anon;
revoke all on public.profiles from authenticated;

grant select, update (display_name, updated_at) on public.profiles to authenticated;
grant select on public.administrative_areas to authenticated;
grant insert, update, delete on public.administrative_areas to authenticated;
grant select, insert, update on public.reports to authenticated;
grant select, insert on public.report_locations to authenticated;
grant select, insert on public.report_images to authenticated;
grant select, insert, update, delete on public.report_reviews to authenticated;
grant select, insert on public.report_status_history to authenticated;
grant select, insert, update, delete on public.duplicate_flags to authenticated;

