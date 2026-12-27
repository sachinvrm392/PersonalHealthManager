begin;
create table public.demo_history(days_ago integer primary key check(days_ago between 0 and 59),sample_date date not null, oxygen int,pulse int,temp numeric,sys int,dia int,breath text,cough text,minutes int);
alter table public.demo_history enable row level security;
revoke all on public.demo_history from anon, authenticated;
grant select on public.demo_history to authenticated;
create policy read_fictional on public.demo_history for select to authenticated using(true);
insert into public.demo_history select d,(now() at time zone 'Asia/Kolkata')::date-d,96-v,82+4*v+d%3,36.7+v*0.1,123+3*v,78+v,case when v>0 then 'Moderate' else 'Mild' end,case when v>1 then 'Moderate' when d%3=0 then 'None' else 'Mild' end,26-4*v from (select d,round(1.4*sin(d*0.45)+0.7*cos(d*1.8))::int v from generate_series(7,59) d) q;
insert into public.demo_history select d,(now() at time zone 'Asia/Kolkata')::date-d,o,p,t,s,b,x,y,m from (values (6,93,96,37.3,135,86,'Severe','Severe',10),(5,94,91,37.1,131,83,'Moderate','Moderate',14),(4,96,83,36.8,125,80,'Mild','Mild',22),(3,95,86,37,128,81,'Moderate','Mild',18),(2,97,79,36.7,121,78,'Mild','Mild',26),(1,96,80,36.6,122,79,'Mild','None',28),(0,97,78,36.7,120,78,'Mild','None',30)) q(d,o,p,t,s,b,x,y,m);
commit;
