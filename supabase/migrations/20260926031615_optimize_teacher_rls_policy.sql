-- Keep one permissive policy per Teacher-table operation.

begin;

drop policy teachers_admin_all on public.teachers;

create policy teachers_admin_insert on public.teachers
for insert to authenticated
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

create policy teachers_admin_update on public.teachers
for update to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]))
with check (public.has_school_role(school_id, array['ADMIN']::text[]));

create policy teachers_admin_delete on public.teachers
for delete to authenticated
using (public.has_school_role(school_id, array['ADMIN']::text[]));

commit;
