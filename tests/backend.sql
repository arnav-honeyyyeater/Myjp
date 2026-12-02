-- Disposable local database, with the Myjp migration applied. Always roll back.
\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'),('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
set local role authenticated;
set local request.jwt.claims='{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"}';
select public.apply_desk(auth.uid(),'11111111-1111-4111-8111-111111111111','{"name":"Aki","goal.2026-12-03":15}','[{"id":"session1","study_day":"2026-12-03","duration_ms":540000}]',true);
select public.apply_desk(auth.uid(),'11111111-1111-4111-8111-111111111111','{"name":"Aki"}','[{"id":"session1","study_day":"2026-12-03","duration_ms":540000}]',true);
select public.set_push_schedule('00:15','Asia/Tokyo');
insert into public.reminder_devices(endpoint,primary_device_id) values('https://fcm.googleapis.com/fcm/send/test','11111111-1111-4111-8111-111111111111');
set local request.jwt.claims='{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"}';
do $$
begin
 if exists(select from public.study_sessions) or exists(select from public.desk_fields) or exists(select from public.reminder_devices) then raise exception 'owner isolation failed'; end if;
 begin
   insert into public.desk_fields(user_id,field,value) values('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','name','"B"');
   raise exception 'cross-owner insert succeeded';
 exception when insufficient_privilege then null; end;
 begin
   perform public.claim_reminders();
   raise exception 'scheduler callable';
 exception when insufficient_privilege then null; end;
end $$;
set local role service_role;
do $$
begin
 if (select count(*) from public.claim_reminders('2026-12-02T15:14Z'))<>0 then raise exception 'early'; end if;
 if (select count(*) from public.claim_reminders('2026-12-02T15:15Z'))<>1 then raise exception 'missing at 9'; end if;
 if (select count(*) from public.claim_reminders('2026-12-02T15:16Z'))<>0 then raise exception 'duplicate'; end if;
end $$;
delete from public.reminder_deliveries;
set local role authenticated;
set local request.jwt.claims='{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"}';
select public.apply_desk(auth.uid(),'22222222-2222-4222-8222-222222222222','{}','[{"id":"session2","study_day":"2026-12-03","duration_ms":60000}]');
do $$ begin
 if (public.read_desk()->'minutes_ms'->>'2026-12-03')::int<>600000 then raise exception 'import/retry double counted'; end if;
end $$;
set local role service_role;
do $$ begin
 if exists(select from public.claim_reminders('2026-12-02T15:16Z')) then raise exception 'sent at ten'; end if;
end $$;
rollback;
