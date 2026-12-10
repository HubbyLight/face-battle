-- 플레이어 (익명 로그인 유저 1:1)
create table public.players (
  id uuid primary key references auth.users on delete cascade,
  nickname text not null,
  emoji text not null default '🙂',
  rating int not null default 1000,
  wins int not null default 0,
  losses int not null default 0,
  created_at timestamptz not null default now()
);

-- 기준 표정 (id 고정)
create table public.expressions (
  id text primary key,
  name text not null,
  description text not null,
  emoji text not null,
  image_path text, -- expressions 버킷 (선택)
  creator_selfie_path text -- expressions 버킷, 제작자 대결 상대
);

-- 대결. a = 만든 사람, b = 상대(사람) 또는 제작자(vs_creator)
create table public.battles (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null default now() + interval '3 seconds',
  expression_id text not null references public.expressions,
  player_a uuid not null references public.players,
  player_b uuid references public.players,
  vs_creator boolean not null default false,
  is_solo boolean not null default false,
  selfie_a text, -- selfies 버킷 경로
  selfie_b text,
  result jsonb, -- AI 판정
  outcome jsonb, -- 투표 + 점수 변동
  winner text check (winner in ('a', 'b')),
  status text not null default 'live' check (status in ('waiting', 'live', 'judging', 'judged', 'retake')),
  created_at timestamptz not null default now()
);
create index on public.battles (status, created_at desc);

create table public.votes (
  battle_id uuid not null references public.battles on delete cascade,
  voter uuid not null default auth.uid() references auth.users on delete cascade,
  choice text not null check (choice in ('a', 'b')),
  created_at timestamptz not null default now(),
  primary key (battle_id, voter)
);

-- RLS: 읽기는 모두, 쓰기는 본인 것만. 판정·점수는 Edge Function(service role)이 쓴다.
alter table public.players enable row level security;
alter table public.expressions enable row level security;
alter table public.battles enable row level security;
alter table public.votes enable row level security;

create policy "read players" on public.players for select using (true);
create policy "insert self" on public.players for insert with check (id = auth.uid());
create policy "update self" on public.players for update using (id = auth.uid());

create policy "read expressions" on public.expressions for select using (true);

create policy "read battles" on public.battles for select using (true);
create policy "create own battle" on public.battles for insert with check (player_a = auth.uid());
create policy "players update battle" on public.battles for update
  using (auth.uid() in (player_a, player_b) or (status = 'waiting' and player_b is null));

create policy "read votes" on public.votes for select using (true);
create policy "vote as self" on public.votes for insert with check (voter = auth.uid());

-- Storage
insert into storage.buckets (id, name, public) values
  ('selfies', 'selfies', true),
  ('expressions', 'expressions', true)
on conflict (id) do nothing;

create policy "upload selfies" on storage.objects for insert to authenticated
  with check (bucket_id = 'selfies');
create policy "overwrite selfies" on storage.objects for update to authenticated
  using (bucket_id = 'selfies' and owner = auth.uid());

-- 표정 시드
insert into public.expressions (id, name, description, emoji) values
  ('smirk', '비웃는 미소', '한쪽 입꼬리만 올리고 눈은 반쯤 내리깐 비웃음', '😏'),
  ('suspicious', '의심의 눈초리', '한쪽 눈썹을 치켜올리고 눈을 가늘게 뜬 의심', '🤨'),
  ('shocked', '깜짝 놀람', '눈썹 번쩍, 눈 크게, 입은 O자로 쩍', '😱'),
  ('dazed', '멍때리기', '초점 없는 눈, 살짝 벌린 입, 넋이 나간 얼굴', '😵‍💫'),
  ('meh', '시큰둥', '무표정에 입은 일자, 세상 귀찮은 눈빛', '😑'),
  ('fakesmile', '억지 미소', '이는 보이게 활짝 웃지만 눈은 전혀 안 웃는 얼굴', '😬'),
  ('pouty', '삐죽 입', '입술을 앞으로 쭉 내밀고 볼을 살짝 부풀린 삐짐', '😗'),
  ('winktongue', '윙크하며 메롱', '한쪽 눈 윙크하고 혀를 쭉 내민 장난', '😜');
