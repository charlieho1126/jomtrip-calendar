-- =============================================================
-- 旅行与假期规划日历 (Trip & Holiday Planning Calendar)
-- Supabase 建表与实时同步 SQL 脚本
-- 请在 Supabase Dashboard -> SQL Editor 中直接运行本脚本
-- =============================================================

-- 1. 朋友名单表 (免注册快速进入)
create table if not exists public.friends (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  avatar_color text not null default '#059669',
  created_at timestamptz not null default now()
);

-- 2. 日期空闲状态表 (Availability Calendar)
create table if not exists public.availabilities (
  id uuid primary key default gen_random_uuid(),
  friend_name text not null references public.friends(name) on update cascade on delete cascade,
  date date not null,
  status text not null check (status in ('available', 'maybe', 'unavailable')),
  updated_at timestamptz not null default now(),
  unique (friend_name, date)
);

create index if not exists idx_availabilities_date on public.availabilities (date);
create index if not exists idx_availabilities_friend on public.availabilities (friend_name);

-- 3. 想去的地方 & 预算卡片表 (Destinations & Budget)
create table if not exists public.destinations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  suggested_days integer not null default 3 check (suggested_days > 0 and suggested_days <= 60),
  budget_rm integer not null default 0 check (budget_rm >= 0),
  budget_flight integer check (budget_flight is null or budget_flight >= 0),
  budget_hotel integer check (budget_hotel is null or budget_hotel >= 0),
  budget_activities integer check (budget_activities is null or budget_activities >= 0),
  recommended_month text,
  notes text,
  reference_url text,
  created_by text not null references public.friends(name) on update cascade on delete cascade,
  created_at timestamptz not null default now()
);

-- 4. 目的地投票表 ("我也想去")
create table if not exists public.destination_votes (
  id uuid primary key default gen_random_uuid(),
  destination_id uuid not null references public.destinations(id) on delete cascade,
  friend_name text not null references public.friends(name) on update cascade on delete cascade,
  created_at timestamptz not null default now(),
  unique (destination_id, friend_name)
);

create index if not exists idx_destination_votes_dest on public.destination_votes (destination_id);

-- =============================================================
-- 权限与 Row Level Security (RLS) 策略
-- 由于本应用采用「免注册群内直连」模式，以下策略允许匿名读写
-- =============================================================
grant usage on schema public to anon, authenticated;
grant all on table public.friends to anon, authenticated;
grant all on table public.availabilities to anon, authenticated;
grant all on table public.destinations to anon, authenticated;
grant all on table public.destination_votes to anon, authenticated;

alter table public.friends enable row level security;
alter table public.availabilities enable row level security;
alter table public.destinations enable row level security;
alter table public.destination_votes enable row level security;

drop policy if exists "Public full access on friends" on public.friends;
create policy "Public full access on friends"
  on public.friends for all using (true) with check (true);

drop policy if exists "Public full access on availabilities" on public.availabilities;
create policy "Public full access on availabilities"
  on public.availabilities for all using (true) with check (true);

drop policy if exists "Public full access on destinations" on public.destinations;
create policy "Public full access on destinations"
  on public.destinations for all using (true) with check (true);

drop policy if exists "Public full access on destination_votes" on public.destination_votes;
create policy "Public full access on destination_votes"
  on public.destination_votes for all using (true) with check (true);

-- =============================================================
-- 开启 Supabase Realtime 实时同步
-- =============================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'friends'
  ) then
    alter publication supabase_realtime add table public.friends;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'availabilities'
  ) then
    alter publication supabase_realtime add table public.availabilities;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'destinations'
  ) then
    alter publication supabase_realtime add table public.destinations;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'destination_votes'
  ) then
    alter publication supabase_realtime add table public.destination_votes;
  end if;
end $$;
