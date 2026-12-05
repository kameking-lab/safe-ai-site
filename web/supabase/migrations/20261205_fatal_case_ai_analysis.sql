-- 死亡事故の事例ごとに、AIが考えた「原因」と「対策3つ」。検査を通ったものだけ入れ、同じ事例では使い回す。
-- 読み書きはサーバー（service_role）だけ。オーナー承認 2026-12-05。
begin;
create table if not exists public.fatal_case_ai_analysis (
  case_id text primary key check (case_id ~ '^\d{4}-D-\d{6}$'),
  cause text not null check (char_length(cause) between 4 and 60),
  measures jsonb not null check (jsonb_typeof(measures) = 'array' and jsonb_array_length(measures) = 3),
  model text not null,
  created_at timestamptz not null default now()
);
alter table public.fatal_case_ai_analysis enable row level security;
revoke all on public.fatal_case_ai_analysis from public, anon, authenticated;
grant select, insert on public.fatal_case_ai_analysis to service_role;
commit;
