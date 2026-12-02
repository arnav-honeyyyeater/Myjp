-- Run once in the dedicated Myjp environment after configuring Vault and deploying the worker.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('myjp-daily-reminders','* * * * *',$job$
 select net.http_post(
   url := (select decrypted_secret from vault.decrypted_secrets where name='myjp_project_url') || '/functions/v1/myjp-reminders',
   headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' ||
     (select decrypted_secret from vault.decrypted_secrets where name='myjp_cron_secret')),
   body := '{}'::jsonb
 );
$job$);
