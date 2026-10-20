-- Stage 5C: authoritative weighted calculations and immutable year policies.
begin;
create schema if not exists app_private;
revoke all on schema app_private from public,anon,authenticated;
create table public.grading_policies (
 id uuid primary key default gen_random_uuid(), school_id uuid not null,
 academic_year_id uuid not null, version integer not null check(version>0),
 rounding_enabled boolean not null default false,
 decimal_places smallint not null default 0 check(decimal_places in (0,1,2)),
 rounding_mode text not null default 'ROUND_HALF_UP' check(rounding_mode='ROUND_HALF_UP'),
 created_by uuid references public.profiles(id) on delete restrict,
 created_at timestamptz not null default now(),
 unique(academic_year_id,version), unique(id,school_id),
 foreign key(academic_year_id,school_id) references public.academic_years(id,school_id) on delete restrict
);
create index grading_policies_school_idx on public.grading_policies(school_id);
create index grading_policies_actor_idx on public.grading_policies(created_by);
alter table public.grading_policies enable row level security;
create policy grading_policies_read on public.grading_policies for select to authenticated
using(public.is_school_member(school_id));
revoke all on public.grading_policies from public,anon,authenticated;
grant select on public.grading_policies to authenticated;
create function public.audit_grading_policy() returns trigger language plpgsql security definer set search_path='' as $$
declare v_previous jsonb;
begin
 select to_jsonb(p) into v_previous from public.grading_policies p
 where academic_year_id=new.academic_year_id and version<new.version order by version desc limit 1;
 insert into public.audit_events(school_id,actor_user_id,action,table_name,record_id,old_data,new_data)
 values(new.school_id,auth.uid(),'INSERT','grading_policies',new.id,v_previous,to_jsonb(new));
 return new;
end; $$;
create trigger grading_policies_audit after insert on public.grading_policies for each row execute function public.audit_grading_policy();
create function public.protect_grading_policy() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'Grading policies are immutable; create a new version'; end; $$;
create trigger grading_policies_immutable before update or delete on public.grading_policies for each row execute function public.protect_grading_policy();
create function public.create_year_grading_policy() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.grading_policies(school_id,academic_year_id,version,created_by) values(new.school_id,new.id,1,auth.uid());
 return new;
end; $$;
create trigger academic_year_default_grading_policy after insert on public.academic_years for each row execute function public.create_year_grading_policy();
insert into public.grading_policies(school_id,academic_year_id,version)
select school_id,id,1 from public.academic_years;
revoke all on function public.audit_grading_policy(),public.protect_grading_policy(),public.create_year_grading_policy() from public,anon,authenticated;

alter table public.final_results alter column normalized_score type numeric,
 add column raw_score numeric,
 add column grading_policy_id uuid references public.grading_policies(id) on delete restrict;
create index final_results_policy_idx on public.final_results(grading_policy_id);

create function app_private.grade_for_score(p_score numeric) returns numeric language sql immutable set search_path='' as $$
 select case when p_score is null or p_score<0 or p_score>100 then null
 when p_score>=80 then 4 when p_score>=75 then 3.5 when p_score>=70 then 3
 when p_score>=65 then 2.5 when p_score>=60 then 2 when p_score>=55 then 1.5
 when p_score>=50 then 1 else 0 end;
$$;

create function app_private.calculate_course(p_offering uuid,p_round boolean default null,p_places integer default null)
returns jsonb language plpgsql stable set search_path='' as $$
declare co record; pol record; v_policy jsonb; v_round boolean; v_places integer;
 v_total numeric; v_assessments integer; v_categories integer; v_issues jsonb:='[]'; v_rows jsonb;
begin
 select c.*,t.academic_year_id,gb.status as gradebook_status into co
 from public.course_offerings c join public.terms t on t.id=c.term_id
 join public.gradebooks gb on gb.course_offering_id=c.id where c.id=p_offering;
 if not found then raise exception 'Offering not found'; end if;
 select * into strict pol from public.grading_policies where academic_year_id=co.academic_year_id order by version desc limit 1;
 v_round:=coalesce(p_round,pol.rounding_enabled); v_places:=coalesce(p_places,pol.decimal_places);
 if v_places not in (0,1,2) then raise exception 'Invalid rounding precision'; end if;
 v_policy:=jsonb_build_object('id',pol.id,'version',pol.version,'rounding_enabled',v_round,'decimal_places',v_places,'rounding_mode','ROUND_HALF_UP');
 select coalesce(sum(weight_percent),0),count(*) into v_total,v_categories from public.assessment_categories where course_offering_id=p_offering and is_active;
 select count(*) into v_assessments from public.assessments where course_offering_id=p_offering and status='ACTIVE';
 if v_total<>100 then v_issues:=v_issues||'"WEIGHTS_TOTAL"'::jsonb; end if;
 if v_assessments=0 then v_issues:=v_issues||'"NO_ASSESSMENTS"'::jsonb; end if;
 if v_categories=0 then v_issues:=v_issues||'"NO_CATEGORIES"'::jsonb; end if;
 if exists(select 1 from public.assessment_categories ac where ac.course_offering_id=p_offering and ac.is_active and not exists(select 1 from public.assessments a where a.category_id=ac.id and a.status='ACTIVE')) then
 v_issues:=v_issues||'"EMPTY_CATEGORY"'::jsonb; end if;
 with roster as (
 select e.id as enrollment_id,ce.id as course_enrollment_id,e.enrollment_number,s.student_code,
 concat_ws(' ',s.title_th,s.first_name_th,s.last_name_th) as student_name,fr.special_result
 from public.enrollments e join public.students s on s.id=e.student_id
 left join public.course_enrollments ce on ce.enrollment_id=e.id and ce.course_offering_id=p_offering
 left join public.final_results fr on fr.course_enrollment_id=ce.id
 where e.school_id=co.school_id and e.section_id=co.section_id and e.academic_year_id=co.academic_year_id and e.status='ACTIVE'
 ), category_totals as (
 select r.enrollment_id,ac.id,ac.name,ac.weight_percent,count(a.id) as assignment_count,
 coalesce(sum(case when ss.score_status='SCORED' then ss.score else 0 end),0) as earned,
 coalesce(sum(case when ss.score_status='EXEMPT' then 0 else a.max_score end),0) as applicable_max,
 count(a.id) filter(where ss.score_status is null or ss.score_status not in ('SCORED','EXEMPT')) as unresolved
 from roster r cross join public.assessment_categories ac
 left join public.assessments a on a.category_id=ac.id and a.course_offering_id=p_offering and a.status='ACTIVE'
 left join public.student_scores ss on ss.assessment_id=a.id and ss.course_enrollment_id=r.course_enrollment_id
 where ac.course_offering_id=p_offering and ac.is_active
 group by r.enrollment_id,ac.id,ac.name,ac.weight_percent
 ), totals as (
 select r.*,coalesce(sum(ct.unresolved),0)::integer as unresolved,
 coalesce(bool_or(ct.applicable_max=0 and ct.assignment_count>0),false) as all_exempt,
 sum(ct.earned/nullif(ct.applicable_max,0)*ct.weight_percent) as weighted_score,
 coalesce(jsonb_agg(jsonb_build_object('id',ct.id,'name',ct.name,'weight',ct.weight_percent,
 'earned',ct.earned::text,'applicable_max',ct.applicable_max::text,'unresolved',ct.unresolved,
 'assignment_count',ct.assignment_count) order by ct.id) filter(where ct.id is not null),'[]') as categories
 from roster r left join category_totals ct on ct.enrollment_id=r.enrollment_id
 group by r.enrollment_id,r.course_enrollment_id,r.enrollment_number,r.student_code,r.student_name,r.special_result
 ), calculated as (
 select *,case when jsonb_array_length(v_issues)=0 and not all_exempt then weighted_score end as raw,
 v_issues||case when all_exempt then '["ALL_EXEMPT_CATEGORY"]'::jsonb else '[]'::jsonb end||
 case when unresolved>0 then '["UNRESOLVED"]'::jsonb else '[]'::jsonb end as issues from totals
 ), rounded as (
 select *,case when v_round then round(raw,v_places) else raw end as final from calculated
 ) select coalesce(jsonb_agg(jsonb_build_object(
 'enrollment_id',enrollment_id,'course_enrollment_id',course_enrollment_id,'student_name',student_name,
 'student_code',student_code,'enrollment_number',enrollment_number,'raw_score',raw::text,'final_score',final::text,
 'grade_value',case when special_result is null then app_private.grade_for_score(final) end,
 'special_result',special_result,'unresolved_count',unresolved,'ready',jsonb_array_length(issues)=0,
 'status',case when v_assessments=0 then 'NO_RESULTS' when raw is null then 'BLOCKED' when unresolved>0 then 'PROVISIONAL' else 'READY' end,
 'issues',issues,'categories',categories) order by enrollment_number nulls last,student_code),'[]') into v_rows from rounded;
 return jsonb_build_object('offering_id',co.id,'school_id',co.school_id,'academic_year_id',co.academic_year_id,
 'gradebook_status',co.gradebook_status,'policy',v_policy,'weight_total',v_total,'issues',v_issues,'rows',v_rows,'frozen',false);
end; $$;

create function public.review_course_results(p_course_offering_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare co record; v_rows jsonb;
begin
 select c.*,gb.status as gradebook_status into co from public.course_offerings c join public.gradebooks gb on gb.course_offering_id=c.id where c.id=p_course_offering_id;
 if auth.uid() is null or co.id is null or not(public.has_school_role(co.school_id,array['ADMIN']::text[]) or public.is_course_teacher(co.id)) then raise exception 'Not authorized'; end if;
 if co.gradebook_status in ('DRAFT','CORRECTION_REQUESTED') then return app_private.calculate_course(co.id); end if;
 select coalesce(jsonb_agg(coalesce(fr.calculation_snapshot->'row',jsonb_build_object(
 'enrollment_id',ce.enrollment_id,'course_enrollment_id',ce.id,'student_name',concat_ws(' ',s.title_th,s.first_name_th,s.last_name_th),
 'student_code',s.student_code,'enrollment_number',e.enrollment_number,'raw_score',fr.raw_score::text,
 'final_score',fr.normalized_score::text,'grade_value',fr.grade_value,'special_result',fr.special_result,
 'status','HISTORICAL','ready',true,'unresolved_count',null,'issues','[]'::jsonb,'categories','[]'::jsonb))||
 jsonb_build_object('policy',fr.calculation_snapshot->'policy','grade_value',fr.grade_value,'special_result',fr.special_result,'final_score',fr.normalized_score::text,'raw_score',fr.raw_score::text) order by e.enrollment_number nulls last,s.student_code),'[]') into v_rows
 from public.final_results fr join public.course_enrollments ce on ce.id=fr.course_enrollment_id
 join public.enrollments e on e.id=ce.enrollment_id join public.students s on s.id=e.student_id where fr.course_offering_id=co.id;
 return jsonb_build_object('offering_id',co.id,'gradebook_status',co.gradebook_status,'rows',v_rows,'frozen',true);
end; $$;
revoke all on function public.review_course_results(uuid) from public,anon;
grant execute on function public.review_course_results(uuid) to authenticated;

-- Retain the compatibility view, now backed by the authoritative weighted engine.
-- Existing columns/relationships remain available; it only exposes an actor's authorized courses.
create or replace view public.course_grade_calculations with(security_invoker=true) as
select co.school_id,co.id as course_offering_id,ce.id as course_enrollment_id,
 (r.value->>'final_score')::numeric as normalized_score,(r.value->>'grade_value')::numeric(2,1) as grade_value,
 (select sum((c->>'earned')::numeric)::numeric(12,2) from jsonb_array_elements(r.value->'categories') c) as earned_score,
 (select sum((c->>'applicable_max')::numeric)::numeric(12,2) from jsonb_array_elements(r.value->'categories') c) as available_score
from public.course_offerings co cross join lateral jsonb_array_elements(public.review_course_results(co.id)->'rows') r(value)
join public.course_enrollments ce on ce.enrollment_id=(r.value->>'enrollment_id')::uuid and ce.course_offering_id=co.id;

create or replace function public.refresh_course_results(p_course_offering_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare v_status text; v_data jsonb; v_row jsonb; v_school uuid; v_ce uuid;
begin
 select status into v_status from public.gradebooks where course_offering_id=p_course_offering_id for update;
 -- Submitted/finalized/locked snapshots are frozen; finalization must not rerun the engine.
 if v_status not in ('DRAFT','CORRECTION_REQUESTED') then return; end if;
 v_data:=app_private.calculate_course(p_course_offering_id); v_school:=(v_data->>'school_id')::uuid;
 for v_row in select value from jsonb_array_elements(v_data->'rows') loop
 insert into public.course_enrollments(school_id,course_offering_id,enrollment_id,status)
 values(v_school,p_course_offering_id,(v_row->>'enrollment_id')::uuid,'ACTIVE')
 on conflict(course_offering_id,enrollment_id) do update set status='ACTIVE' where public.course_enrollments.status is distinct from 'ACTIVE'
 returning id into v_ce;
 if v_ce is null then select id into v_ce from public.course_enrollments where course_offering_id=p_course_offering_id and enrollment_id=(v_row->>'enrollment_id')::uuid; end if;
 v_row:=jsonb_set(v_row,'{course_enrollment_id}',to_jsonb(v_ce));
 insert into public.final_results(school_id,course_offering_id,course_enrollment_id,normalized_score,raw_score,grade_value,grading_policy_id,calculation_snapshot,calculated_at)
 values(v_school,p_course_offering_id,v_ce,(v_row->>'final_score')::numeric,(v_row->>'raw_score')::numeric,
 (v_row->>'grade_value')::numeric,(v_data->'policy'->>'id')::uuid,jsonb_build_object('engine','5C','policy',v_data->'policy','row',v_row),now())
 on conflict(course_enrollment_id) do update set normalized_score=excluded.normalized_score,raw_score=excluded.raw_score,
 grade_value=case when public.final_results.special_result is null then excluded.grade_value end,
 grading_policy_id=excluded.grading_policy_id,calculation_snapshot=excluded.calculation_snapshot,calculated_at=excluded.calculated_at,updated_at=now();
 end loop;
end; $$;
revoke all on function public.refresh_course_results(uuid) from public,anon,authenticated;

create function public.validate_result_readiness() returns trigger language plpgsql security definer set search_path='' as $$
declare v_data jsonb;
begin
 if new.status='SUBMITTED' and old.status in ('DRAFT','CORRECTION_REQUESTED') then
 v_data:=app_private.calculate_course(new.course_offering_id);
 if jsonb_array_length(v_data->'rows')=0 or jsonb_array_length(v_data->'issues')>0 or exists(select 1 from jsonb_array_elements(v_data->'rows') r where not (r->>'ready')::boolean) then
 raise exception 'Results are not ready; resolve category configuration, exemptions and unresolved scores'; end if;
 end if;
 return new;
end; $$;
create trigger gradebooks_result_readiness before update on public.gradebooks for each row execute function public.validate_result_readiness();
revoke all on function public.validate_result_readiness() from public,anon,authenticated;

create function app_private.policy_preview(p_year uuid,p_round boolean,p_places integer) returns jsonb
language plpgsql stable set search_path='' as $$
declare y record; pol record; co record; before_data jsonb; after_data jsonb;
 v_changes jsonb:='[]';v_courses jsonb:='[]';v_used integer:=0;v_preserved integer:=0;v_payload jsonb;
begin
 if p_round is null or p_places is null or p_places not in (0,1,2) then raise exception 'Invalid policy settings'; end if;
 select * into y from public.academic_years where id=p_year;
 select * into pol from public.grading_policies where academic_year_id=p_year order by version desc limit 1;
 for co in select c.id,gb.status from public.course_offerings c join public.terms t on t.id=c.term_id
 join public.gradebooks gb on gb.course_offering_id=c.id where t.academic_year_id=p_year order by c.id loop
 if exists(select 1 from public.student_scores where course_offering_id=co.id) or exists(select 1 from public.final_results where course_offering_id=co.id) then v_used:=v_used+1;end if;
 if co.status not in ('DRAFT','CORRECTION_REQUESTED') then v_preserved:=v_preserved+1;continue;end if;
 before_data:=app_private.calculate_course(co.id);after_data:=app_private.calculate_course(co.id,p_round,p_places);
 v_courses:=v_courses||jsonb_build_object('id',co.id,'before',before_data,'after',after_data);
 select v_changes||coalesce(jsonb_agg(jsonb_build_object('offering_id',co.id,'student_name',a->>'student_name',
 'student_code',a->>'student_code','before_score',b->>'final_score','after_score',a->>'final_score',
 'before_grade',b->'grade_value','after_grade',a->'grade_value','status',a->>'status')),'[]') into v_changes
 from jsonb_array_elements(after_data->'rows') a join jsonb_array_elements(before_data->'rows') b on a->>'enrollment_id'=b->>'enrollment_id'
 where (a->>'final_score')::numeric is distinct from (b->>'final_score')::numeric or a->'grade_value' is distinct from b->'grade_value';
 end loop;
 v_payload:=jsonb_build_object('academic_year_id',p_year,'current_policy',to_jsonb(pol),'rounding_enabled',p_round,'decimal_places',p_places,
 'used_courses',v_used,'preserved_courses',v_preserved,'changes',v_changes);
 return v_payload||jsonb_build_object('fingerprint',md5((v_payload||jsonb_build_object('basis',v_courses))::text));
end; $$;
create function public.preview_grading_policy(p_academic_year_id uuid,p_rounding_enabled boolean,p_decimal_places integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v_school uuid;
begin
 select school_id into v_school from public.academic_years where id=p_academic_year_id;
 if auth.uid() is null or v_school is null or not public.has_school_role(v_school,array['ADMIN']::text[]) then raise exception 'Admin required';end if;
 return app_private.policy_preview(p_academic_year_id,p_rounding_enabled,p_decimal_places);
end; $$;
create function public.save_grading_policy(p_academic_year_id uuid,p_rounding_enabled boolean,p_decimal_places integer,p_fingerprint text,p_acknowledge boolean default false) returns uuid
language plpgsql security definer set search_path='' as $$
declare v_school uuid; v_preview jsonb; v_policy public.grading_policies; v_id uuid;
begin
 select school_id into v_school from public.academic_years where id=p_academic_year_id for update;
 if auth.uid() is null or v_school is null or not public.has_school_role(v_school,array['ADMIN']::text[]) then raise exception 'Admin required';end if;
 perform 1 from public.gradebooks gb join public.course_offerings co on co.id=gb.course_offering_id join public.terms t on t.id=co.term_id
 where t.academic_year_id=p_academic_year_id order by gb.id for update of gb;
 v_preview:=app_private.policy_preview(p_academic_year_id,p_rounding_enabled,p_decimal_places);
 if p_fingerprint is null or p_fingerprint is distinct from v_preview->>'fingerprint' then raise exception 'Policy preview changed; preview again';end if;
 if (v_preview->>'used_courses')::int>0 and not coalesce(p_acknowledge,false) then raise exception 'Used policy change requires confirmation';end if;
 select * into v_policy from public.grading_policies where academic_year_id=p_academic_year_id order by version desc limit 1;
 if v_policy.rounding_enabled=p_rounding_enabled and v_policy.decimal_places=p_decimal_places then return v_policy.id;end if;
 insert into public.grading_policies(school_id,academic_year_id,version,rounding_enabled,decimal_places,created_by)
 values(v_school,p_academic_year_id,v_policy.version+1,p_rounding_enabled,p_decimal_places,auth.uid()) returning id into v_id;
 return v_id;
end; $$;
revoke all on function public.preview_grading_policy(uuid,boolean,integer),public.save_grading_policy(uuid,boolean,integer,text,boolean) from public,anon;
grant execute on function public.preview_grading_policy(uuid,boolean,integer),public.save_grading_policy(uuid,boolean,integer,text,boolean) to authenticated;
revoke all on all functions in schema app_private from public,anon,authenticated;
commit;
