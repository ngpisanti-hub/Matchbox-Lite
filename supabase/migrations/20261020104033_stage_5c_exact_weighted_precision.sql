-- Exact rational accumulation avoids classifying 1/3 * 60 just below 20.
begin;
create function app_private.exact_weighted_result(p_categories jsonb,p_round boolean,p_places integer)
returns jsonb language plpgsql immutable set search_path='' as $$
declare c jsonb; n numeric:=0; d numeric:=1; cn numeric; cd numeric; a numeric; b numeric; remainder numeric;
 raw numeric; applied numeric; factor numeric; grade numeric;
begin
 if p_places not in (0,1,2) then raise exception 'Invalid rounding precision';end if;
 for c in select value from jsonb_array_elements(p_categories) loop
 if (c->>'applicable_max')::numeric<=0 then return null;end if;
 -- Scores, maxima and category weights have at most two decimal places.
 cn:=(c->>'earned')::numeric*100*(c->>'weight')::numeric*100;
 cd:=(c->>'applicable_max')::numeric*10000;
 n:=n*cd+cn*d;d:=d*cd;
 a:=abs(n);b:=d;
 while b<>0 loop remainder:=mod(a,b);a:=b;b:=remainder;end loop;
 if a>0 then n:=div(n,a);d:=div(d,a);end if;
 end loop;
 raw:=n/d;
 if p_round then
 factor:=power(10::numeric,p_places);
 applied:=div(2*n*factor+d,2*d)/factor;
 grade:=app_private.grade_for_score(applied);
 else
 applied:=raw;
 grade:=case when n<0 or n>100*d then null when n>=80*d then 4 when n>=75*d then 3.5
 when n>=70*d then 3 when n>=65*d then 2.5 when n>=60*d then 2 when n>=55*d then 1.5
 when n>=50*d then 1 else 0 end;
 end if;
 return jsonb_build_object('raw_score',raw::text,'final_score',applied::text,'grade_value',grade,'numerator',n::text,'denominator',d::text);
end; $$;
revoke all on function app_private.exact_weighted_result(jsonb,boolean,integer) from public,anon,authenticated;
create or replace function app_private.calculate_course(p_offering uuid,p_round boolean default null,p_places integer default null)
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
 coalesce(jsonb_agg(jsonb_build_object('id',ct.id,'name',ct.name,'weight',ct.weight_percent,
 'earned',ct.earned::text,'applicable_max',ct.applicable_max::text,'unresolved',ct.unresolved,
 'assignment_count',ct.assignment_count) order by ct.id) filter(where ct.id is not null),'[]') as categories
 from roster r left join category_totals ct on ct.enrollment_id=r.enrollment_id
 group by r.enrollment_id,r.course_enrollment_id,r.enrollment_number,r.student_code,r.student_name,r.special_result
 ), precise as (
 select *,app_private.exact_weighted_result(categories,v_round,v_places) as exact_result from totals
 ), calculated as (
 select *,case when jsonb_array_length(v_issues)=0 and not all_exempt then (exact_result->>'raw_score')::numeric end as raw,
 v_issues||case when all_exempt then '["ALL_EXEMPT_CATEGORY"]'::jsonb else '[]'::jsonb end||
 case when unresolved>0 then '["UNRESOLVED"]'::jsonb else '[]'::jsonb end as issues from precise
 ), rounded as (
 select *,case when raw is not null then (exact_result->>'final_score')::numeric end as final from calculated
 ) select coalesce(jsonb_agg(jsonb_build_object(
 'enrollment_id',enrollment_id,'course_enrollment_id',course_enrollment_id,'student_name',student_name,
 'student_code',student_code,'enrollment_number',enrollment_number,'raw_score',raw::text,'final_score',final::text,
 'grade_value',case when special_result is null and raw is not null then (exact_result->>'grade_value')::numeric end,
 'special_result',special_result,'unresolved_count',unresolved,'ready',jsonb_array_length(issues)=0,
 'status',case when v_assessments=0 then 'NO_RESULTS' when raw is null then 'BLOCKED' when unresolved>0 then 'PROVISIONAL' else 'READY' end,
 'issues',issues,'categories',categories,'exact_numerator',exact_result->>'numerator','exact_denominator',exact_result->>'denominator') order by enrollment_number nulls last,student_code),'[]') into v_rows from rounded;
 return jsonb_build_object('offering_id',co.id,'school_id',co.school_id,'academic_year_id',co.academic_year_id,
 'gradebook_status',co.gradebook_status,'policy',v_policy,'weight_total',v_total,'issues',v_issues,'rows',v_rows,'frozen',false);
end; $$;


commit;
