-- Run score-reference validation with the trigger owner's visibility. The
-- function is not callable by application roles and still validates every row.

begin;

alter function public.validate_student_score() security definer;
revoke all on function public.validate_student_score() from public, anon, authenticated;

commit;
