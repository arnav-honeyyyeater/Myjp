create table public.desk_fields (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  field text not null check(length(field) between 1 and 100),
  value jsonb not null check(pg_column_size(value)<65536),
  primary key(user_id,field)
);
create table public.study_sessions (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null check(length(id) between 1 and 100),
  study_day date not null,
  duration_ms bigint not null check(duration_ms>0 and duration_ms<=9007199254740991),
  recorded_at timestamptz not null default now(),
  primary key(user_id,id)
);
create index on public.study_sessions(user_id,study_day);
create table public.reminder_devices (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint text primary key check(length(endpoint)<=4096 and endpoint ~ '^https://(fcm\.googleapis\.com/(fcm/send|wp)/[A-Za-z0-9_.:~-]+|updates\.push\.services\.mozilla\.com/wpush/v[12]/[A-Za-z0-9_.~-]+|web\.push\.apple\.com/[A-Za-z0-9_.~-]+)$'),
  primary_device_id uuid not null,
  unique(user_id,primary_device_id)
);
create table public.reminder_schedule (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  local_time time not null,
  zone text not null check(length(zone)<=64)
);
create function public.check_reminder_zone() returns trigger language plpgsql set search_path='' as $$
begin
  if not exists(select from pg_catalog.pg_timezone_names where name=new.zone) then
    raise exception 'Unknown timezone';
  end if;
  return new;
end $$;
create trigger check_zone before insert or update on public.reminder_schedule
for each row execute function public.check_reminder_zone();
create table public.reminder_deliveries (
  endpoint text references public.reminder_devices on delete cascade,
  study_day date,
  primary key(endpoint,study_day)
);
do $$
declare t text;
begin
  foreach t in array array['desk_fields','study_sessions','reminder_devices','reminder_schedule','reminder_deliveries'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant all on public.%I to service_role',t);
    if t <> 'reminder_deliveries' then
      execute format('create policy owner on public.%I to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()))',t);
      execute format('grant select,insert on public.%I to authenticated',t);
    end if;
  end loop;
end $$;
grant update(value) on public.desk_fields to authenticated;
grant update(local_time,zone) on public.reminder_schedule to authenticated;
grant delete on public.reminder_devices to authenticated;

-- Each browser operation is retriable, including after an ambiguous HTTP response.
create table public.desk_receipts (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  operation uuid not null,
  primary key(user_id,operation)
);
alter table public.desk_receipts enable row level security;
revoke all on public.desk_receipts from public,anon,authenticated;
grant select,insert on public.desk_receipts to authenticated;
create policy owner on public.desk_receipts to authenticated using (user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

create function public.apply_desk(expected_user uuid, operation_id uuid, fields jsonb, sessions jsonb, importing boolean default false)
returns void language plpgsql security invoker set search_path='' as $$
begin
  if expected_user is distinct from auth.uid() then raise exception 'Account changed'; end if;
  insert into public.desk_receipts(operation) values(operation_id) on conflict do nothing;
  if not found then return; end if;
  if importing then
    insert into public.desk_fields(field,value) select key,value from jsonb_each(fields) on conflict do nothing;
  else
    insert into public.desk_fields(field,value) select key,value from jsonb_each(fields)
    on conflict(user_id,field) do update set value=excluded.value;
  end if;
  if not importing and fields ? 'time' then
    update public.reminder_schedule set local_time=(fields->>'time')::time where user_id=auth.uid();
  end if;
  insert into public.study_sessions(id,study_day,duration_ms)
  select id,study_day,duration_ms from jsonb_to_recordset(sessions) as s(id text,study_day date,duration_ms bigint)
  on conflict do nothing;
end $$;

create function public.read_desk() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
 'fields',coalesce((select jsonb_object_agg(field,value) from public.desk_fields where user_id=auth.uid()),'{}'::jsonb),
 'minutes_ms',coalesce((select jsonb_object_agg(study_day,total) from
 (select study_day,sum(duration_ms) total from public.study_sessions where user_id=auth.uid() group by study_day) d),'{}'::jsonb))
$$;
revoke all on function public.apply_desk(uuid,uuid,jsonb,jsonb,boolean), public.read_desk() from public,anon;
grant execute on function public.apply_desk(uuid,uuid,jsonb,jsonb,boolean), public.read_desk() to authenticated;

create function public.claim_reminders(at_time timestamptz default now()) returns table(endpoint text,study_day date)
language sql volatile security invoker set search_path='' as $$
 insert into public.reminder_deliveries(endpoint,study_day)
 select d.endpoint,local_now::date from public.reminder_devices d
 join public.reminder_schedule s using(user_id)
 cross join lateral (select at_time at time zone s.zone local_now) z
 where local_now::time >= s.local_time
 and local_now-(local_now::date+s.local_time)<interval '10 minutes'
 and coalesce((select sum(l.duration_ms) from public.study_sessions l where l.user_id=d.user_id and l.study_day=local_now::date),0)<600000
 and not exists(select from public.reminder_deliveries done where done.endpoint=d.endpoint and done.study_day=local_now::date)
 order by d.endpoint limit 100 on conflict do nothing returning endpoint,study_day
$$;
revoke all on function public.claim_reminders(timestamptz) from public,anon,authenticated;
grant execute on function public.claim_reminders(timestamptz) to service_role;

create function public.set_push_schedule(alarm time,tz text) returns void
language sql security invoker set search_path='' as $$
 insert into public.reminder_schedule(local_time,zone) values(alarm,tz)
 on conflict(user_id) do update set local_time=excluded.local_time,zone=excluded.zone
$$;
revoke all on function public.set_push_schedule(time,text) from public,anon;
grant execute on function public.set_push_schedule(time,text) to authenticated;

-- Rotate a device's subscription and set its account schedule in one transaction.
create function public.register_myjp_device(target text, device_id uuid, alarm time, tz text)
returns void language plpgsql security invoker set search_path='' as $$
begin
  delete from public.reminder_devices where user_id=auth.uid() and primary_device_id=device_id and endpoint<>target;
  insert into public.reminder_devices(endpoint,primary_device_id) values(target,device_id)
  on conflict(endpoint) do nothing;
  if not exists(select from public.reminder_devices where user_id=auth.uid() and endpoint=target and primary_device_id=device_id)
  then raise exception 'Subscription belongs to another device'; end if;
  perform public.set_push_schedule(alarm,tz);
end $$;
revoke all on function public.register_myjp_device(text,uuid,time,text) from public,anon;
grant execute on function public.register_myjp_device(text,uuid,time,text) to authenticated;
