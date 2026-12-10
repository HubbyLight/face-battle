-- 40초 지나도 판정 없는 대결: abandoned 상태 + 20초마다 sweep 함수 호출
alter table public.battles drop constraint battles_status_check;
alter table public.battles add constraint battles_status_check
  check (status in ('waiting', 'live', 'judging', 'judged', 'retake', 'abandoned'));

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'sweep-stale-battles',
  '20 seconds',
  $$ select net.http_post(url := 'https://fuuzmqpptudnumwyqylc.supabase.co/functions/v1/sweep', body := '{}'::jsonb) $$
);
