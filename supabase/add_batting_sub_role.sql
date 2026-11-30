-- batting_stats に「代打・代走」の区分を追加
--
-- 打順の欄で 1〜20 の数字の代わりに「代打」「代走」を選べるようにする。
-- batting_order（数値）を文字列に変えると並び順や既存データの扱いが崩れるため、別の列にする。
--   sub_role: 'PH' = 代打 / 'PR' = 代走 / null = 通常（打順の数字で記録）
-- 代打・代走の行は batting_order を null にして保存する（試合詳細では打順の後ろに並ぶ）。
--
-- 試合編集の保存用関数 replace_game_stats も sub_role を保存するよう入れ替える（末尾。replace_game_stats.sql と同じ内容）。
--
-- 適用方法: Supabase Dashboard → SQL Editor でこのファイルの内容を実行する（これ1つでよい）。
-- ※ これを実行するまで、試合入力の保存は「column not found」エラーで失敗し、
--   試合編集で選んだ代打・代走は保存されません（打順なしとして保存される）。

alter table public.batting_stats
  add column if not exists sub_role text;

do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.batting_stats'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%sub_role%'
  loop
    execute format('alter table public.batting_stats drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.batting_stats
  add constraint batting_stats_sub_role_check check (sub_role in ('PH', 'PR'));

-- ↓ replace_game_stats.sql と同じ（sub_role を保存する版）
create or replace function public.replace_game_stats(
  p_game_id uuid,
  p_batting jsonb default '[]'::jsonb,
  p_pitching jsonb default '[]'::jsonb
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  delete from batting_stats where game_id = p_game_id;
  delete from pitching_stats where game_id = p_game_id;

  insert into batting_stats (
    game_id, player_id, batting_order, sub_role,
    pa, ab, hits, doubles, triples, hr, rbi, runs, sb,
    risp_ab, risp_hits, k, bb, hbp, sac_bunt, sac_fly,
    gidp, reach_on_error, errors, cs
  )
  select
    p_game_id,
    (r->>'player_id')::uuid,
    (r->>'batting_order')::int,
    nullif(r->>'sub_role', ''),
    coalesce((r->>'pa')::int, 0),
    coalesce((r->>'ab')::int, 0),
    coalesce((r->>'hits')::int, 0),
    coalesce((r->>'doubles')::int, 0),
    coalesce((r->>'triples')::int, 0),
    coalesce((r->>'hr')::int, 0),
    coalesce((r->>'rbi')::int, 0),
    coalesce((r->>'runs')::int, 0),
    coalesce((r->>'sb')::int, 0),
    coalesce((r->>'risp_ab')::int, 0),
    coalesce((r->>'risp_hits')::int, 0),
    coalesce((r->>'k')::int, 0),
    coalesce((r->>'bb')::int, 0),
    coalesce((r->>'hbp')::int, 0),
    coalesce((r->>'sac_bunt')::int, 0),
    coalesce((r->>'sac_fly')::int, 0),
    coalesce((r->>'gidp')::int, 0),
    coalesce((r->>'reach_on_error')::int, 0),
    coalesce((r->>'errors')::int, 0),
    coalesce((r->>'cs')::int, 0)
  from jsonb_array_elements(coalesce(p_batting, '[]'::jsonb)) as r;

  insert into pitching_stats (
    game_id, player_id,
    is_win, is_hold, is_save, is_loss, is_cg, is_sho,
    ip, pitch_count, runs, er,
    hits_allowed, hr_allowed, k, bb, hbp, balk, wp
  )
  select
    p_game_id,
    (r->>'player_id')::uuid,
    coalesce((r->>'is_win')::boolean, false),
    coalesce((r->>'is_hold')::boolean, false),
    coalesce((r->>'is_save')::boolean, false),
    coalesce((r->>'is_loss')::boolean, false),
    coalesce((r->>'is_cg')::boolean, false),
    coalesce((r->>'is_sho')::boolean, false),
    coalesce((r->>'ip')::numeric, 0),
    coalesce((r->>'pitch_count')::int, 0),
    coalesce((r->>'runs')::int, 0),
    coalesce((r->>'er')::int, 0),
    coalesce((r->>'hits_allowed')::int, 0),
    coalesce((r->>'hr_allowed')::int, 0),
    coalesce((r->>'k')::int, 0),
    coalesce((r->>'bb')::int, 0),
    coalesce((r->>'hbp')::int, 0),
    coalesce((r->>'balk')::int, 0),
    coalesce((r->>'wp')::int, 0)
  from jsonb_array_elements(coalesce(p_pitching, '[]'::jsonb)) as r;
end;
$$;

-- 未認証ユーザーには実行権限自体を与えない（RLSに加えた多層防御）
-- ※ PUBLIC からも revoke しないと意味がない（関数作成時に PUBLIC へ自動付与されるため）
revoke execute on function public.replace_game_stats(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.replace_game_stats(uuid, jsonb, jsonb) to authenticated, service_role;
