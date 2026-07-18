-- Meal CRM SaaS 스키마
-- Supabase SQL Editor에서 실행

-- 고객 테이블
create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null default '',
  company text not null default '',
  dept text not null default '',
  title text not null default '',
  phone text not null default '',
  email text not null default '',
  work_phone text not null default '',
  address text not null default '',
  card_date text not null default '',
  food text not null default '',
  memo text not null default '',
  cycle_days integer,
  active boolean not null default true,
  source text not null default 'app',
  created_at timestamptz not null default now()
);

-- 약속 테이블
create table if not exists meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  client_ids uuid[] not null default '{}',
  date text not null default '',
  slot text not null default 'lunch' check (slot in ('lunch', 'dinner', 'golf')),
  time text not null default '',
  place text not null default '',
  title text not null default '',
  memo text not null default '',
  status text not null default 'planned' check (status in ('planned', 'done', 'cancelled')),
  gcal_uid text not null default '',
  source text not null default 'app',
  created_at timestamptz not null default now()
);

-- 설정 테이블
create table if not exists settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users on delete cascade,
  ics_url text not null default '',
  default_cycle_days integer not null default 30,
  slot_config jsonb not null default '{
    "lunch": {"startHour": 11, "endHour": 15, "defaultTime": "12:00", "durationMin": 90},
    "dinner": {"startHour": 17, "endHour": 22, "defaultTime": "18:30", "durationMin": 120},
    "golf": {"startHour": 4, "endHour": 11, "defaultTime": "07:00", "durationMin": 240}
  }'::jsonb
);

-- 인덱스
create index if not exists idx_clients_user on clients (user_id);
create index if not exists idx_meals_user_date on meals (user_id, date);
create index if not exists idx_meals_gcal_uid on meals (user_id, gcal_uid) where gcal_uid <> '';

-- RLS 활성화
alter table clients enable row level security;
alter table meals enable row level security;
alter table settings enable row level security;

-- RLS 정책: 자기 데이터만 보고 수정 가능
create policy "clients_select_own" on clients for select using (auth.uid() = user_id);
create policy "clients_insert_own" on clients for insert with check (auth.uid() = user_id);
create policy "clients_update_own" on clients for update using (auth.uid() = user_id);
create policy "clients_delete_own" on clients for delete using (auth.uid() = user_id);

create policy "meals_select_own" on meals for select using (auth.uid() = user_id);
create policy "meals_insert_own" on meals for insert with check (auth.uid() = user_id);
create policy "meals_update_own" on meals for update using (auth.uid() = user_id);
create policy "meals_delete_own" on meals for delete using (auth.uid() = user_id);

create policy "settings_select_own" on settings for select using (auth.uid() = user_id);
create policy "settings_insert_own" on settings for insert with check (auth.uid() = user_id);
create policy "settings_update_own" on settings for update using (auth.uid() = user_id);
