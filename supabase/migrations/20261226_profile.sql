create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 trial_started_at timestamptz not null default now(),
 version integer not null default 0,
 settings jsonb not null default '{}'
);
create table public.daily_checkins (
 patient_id uuid references profiles on delete cascade,
 checkin_date date not null,
 recorded_by uuid not null references auth.users on delete cascade,
 reading jsonb not null, primary key(patient_id,checkin_date)
);
do $$
declare tab text;
begin
 foreach tab in array array['medications','action_plans','health_summaries','exercise_completions','report_summaries'] loop
 execute format('create table public.%I(patient_id uuid primary key references public.profiles on delete cascade, content jsonb)',tab);
 end loop;
 foreach tab in array array['profiles','daily_checkins','medications','action_plans','health_summaries','exercise_completions','report_summaries'] loop
 execute format('alter table public.%I enable row level security',tab);
 execute format('revoke all on public.%I from anon, authenticated',tab);
 end loop;
end $$;
-- Only authenticated, owner-scoped functions access rows.
create function public.open_profile() returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'Sign in required'; end if;
 insert into profiles(id) values(uid) on conflict do nothing;
 return (select jsonb_build_object('remaining',greatest(0,15-floor(extract(epoch from now()-trial_started_at)/86400)),
 'payload',settings||jsonb_build_object('version',version,
 'rows',coalesce((select jsonb_agg(reading order by checkin_date desc) from daily_checkins where patient_id=uid),'[]'::jsonb),
 'medications',(select content from medications where patient_id=uid),
 'plan',(select content from action_plans where patient_id=uid),
 'answers',coalesce((select content from health_summaries where patient_id=uid),'{}'),
 'done',coalesce((select content from exercise_completions where patient_id=uid),'{}'),
 'reviewed',(select content from report_summaries where patient_id=uid))) from profiles where id=uid);
end $$;
create function public.write_profile(payload jsonb, expected int) returns int language plpgsql security definer set search_path=public,pg_temp as $$
declare uid uuid:=auth.uid(); new_version int;
begin
 update profiles set settings=payload-array['rows','answers','medications','plan','reviewed','done','version'],version=version+1
 where id=uid and version=expected and trial_started_at+interval '15 days'>now() returning version into new_version;
 if not found then raise exception 'Refresh account or check trial'; end if;
 insert into daily_checkins select uid,(item->>'date')::date,uid,item from jsonb_array_elements(payload->'rows') item
 on conflict(patient_id,checkin_date) do update set reading=excluded.reading;
 insert into medications values(uid,payload->'medications') on conflict(patient_id) do update set content=excluded.content;
 insert into action_plans values(uid,payload->'plan') on conflict(patient_id) do update set content=excluded.content;
 insert into exercise_completions values(uid,payload->'done') on conflict(patient_id) do update set content=excluded.content;
 insert into health_summaries values(uid,payload->'answers') on conflict(patient_id) do update set content=excluded.content;
 insert into report_summaries values(uid,payload->'reviewed') on conflict(patient_id) do update set content=excluded.content;
 return new_version;
end $$;
create function public.delete_profile() returns void language sql security definer set search_path='' as $$ delete from auth.users where id=auth.uid() $$;
revoke execute on function public.open_profile(),public.write_profile(jsonb,int),public.delete_profile() from public,anon;
grant execute on function public.open_profile(),public.write_profile(jsonb,int),public.delete_profile() to authenticated;
