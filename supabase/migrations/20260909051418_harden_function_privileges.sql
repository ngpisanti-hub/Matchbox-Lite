-- Matchbox Lite — Stage 2 hosted-project privilege hardening
--
-- Hosted Supabase projects grant function execution directly to API roles.
-- Revoking only from PUBLIC therefore does not remove those explicit grants.

-- Trigger-only and internal functions are never client RPC entrypoints.
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.protect_last_school_admin() from public, anon, authenticated;
revoke execute on function public.validate_course_offering_teacher() from public, anon, authenticated;
revoke execute on function public.validate_course_enrollment() from public, anon, authenticated;
revoke execute on function public.validate_student_score() from public, anon, authenticated;
revoke execute on function public.validate_assessment_max_score() from public, anon, authenticated;
revoke execute on function public.validate_special_result() from public, anon, authenticated;
revoke execute on function public.revalidate_ms_attendance() from public, anon, authenticated;
revoke execute on function public.handle_new_auth_user() from public, anon, authenticated;
revoke execute on function public.create_gradebook_for_offering() from public, anon, authenticated;
revoke execute on function public.write_audit_event() from public, anon, authenticated;
revoke execute on function public.refresh_course_results(uuid) from public, anon, authenticated;

-- These caller-aware authorization helpers and controlled RPC entrypoints are
-- intentionally available to signed-in users only.
revoke execute on function public.has_school_role(uuid, text[]) from public, anon;
revoke execute on function public.is_school_member(uuid) from public, anon;
revoke execute on function public.is_course_teacher(uuid) from public, anon;
revoke execute on function public.can_edit_course(uuid) from public, anon;
revoke execute on function public.can_view_student(uuid) from public, anon;
revoke execute on function public.set_special_result(uuid, text, numeric) from public, anon;
revoke execute on function public.transition_gradebook(uuid, text, text) from public, anon;

grant execute on function public.has_school_role(uuid, text[]) to authenticated;
grant execute on function public.is_school_member(uuid) to authenticated;
grant execute on function public.is_course_teacher(uuid) to authenticated;
grant execute on function public.can_edit_course(uuid) to authenticated;
grant execute on function public.can_view_student(uuid) to authenticated;
grant execute on function public.set_special_result(uuid, text, numeric) to authenticated;
grant execute on function public.transition_gradebook(uuid, text, text) to authenticated;
