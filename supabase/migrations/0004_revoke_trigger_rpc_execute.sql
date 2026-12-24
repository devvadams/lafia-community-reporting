-- =============================================================================
-- Migration 0004: Tighten EXECUTE grants on SECURITY DEFINER trigger and helper
-- functions (Supabase Security Advisor remediation)
-- =============================================================================

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_new_report_status_history() from public, anon, authenticated;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
