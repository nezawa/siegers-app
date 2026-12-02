-- マネージャーのテーブル
--
-- players に区分の列を足すのではなく別テーブルにしている。
-- players は試合入力の選手候補・成績集計の対象なので、そこにマネージャーが混ざらないようにするため。
--
-- 適用方法: Supabase Dashboard → SQL Editor でこのファイルの内容を実行する。
-- ※ これを実行するまで、管理ページの「マネージャー管理」は表示・登録ともにエラーになります。

create table if not exists public.managers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  notes text,
  created_at timestamptz not null default now()
);

-- RLS: 閲覧は全員可、書き込みは認証済みユーザーのみ
alter table public.managers enable row level security;

drop policy if exists "managers_public_read" on public.managers;
create policy "managers_public_read" on public.managers
  for select using (true);

drop policy if exists "managers_authenticated_write" on public.managers;
create policy "managers_authenticated_write" on public.managers
  for all to authenticated using (true) with check (true);

-- 試合ごとのマネージャー出席（試合 × マネージャーの対応表）
-- 試合を削除したら出席記録も消える（cascade）。
-- 出席記録のあるマネージャーは削除できない（restrict。選手が成績ありだと削除できないのと同じ扱い）。
-- ※ このブロックを実行するまで、試合入力・編集の保存がエラーになります（試合詳細にマネージャーが出ないだけで表示は動く）。
create table if not exists public.game_managers (
  game_id uuid not null references public.games(id) on delete cascade,
  manager_id uuid not null references public.managers(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (game_id, manager_id)
);

alter table public.game_managers enable row level security;

drop policy if exists "game_managers_public_read" on public.game_managers;
create policy "game_managers_public_read" on public.game_managers
  for select using (true);

drop policy if exists "game_managers_authenticated_write" on public.game_managers;
create policy "game_managers_authenticated_write" on public.game_managers
  for all to authenticated using (true) with check (true);
