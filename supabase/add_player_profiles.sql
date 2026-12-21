-- 選手名鑑のプロフィール項目を players / managers に追加し、旧成績サイト（tsuruoka）の名鑑データを取り込む
--
-- 「小雀シーガーズとは」ページの選手名鑑と、選手詳細ページのプロフィールで使う。
-- 選手とスタッフ（マネージャー）で同じ項目を持たせ、表示・編集の部品を共通にする。
-- 写真は最初は public/roster/ の画像（旧サイトから移したもの）を指し、
-- （ファイル名は選手が player-背番号.jpg、スタッフが manager-番号.jpg。番号は旧サイトのスタッフの並び順）
-- 管理画面からアップロードした写真は Storage の player-photos バケットに置いて、その URL を photo_url に入れる。
-- in_directory=false の人は名鑑に出さない（旧背番号のまま残っている #100 松岡など）。
--
-- データの取り込みは、選手は背番号、スタッフは名前で突き合わせる。
-- 何度実行しても同じ結果になる（列追加は if not exists、取り込みは上書き）。
-- ※ 管理画面で名鑑を編集したあとに再実行すると、取り込みデータで上書きされるので注意。
--
-- 適用方法: Supabase Dashboard → SQL Editor でこのファイルの内容を実行する。
-- ※ 実行するまで、名鑑には名前と背番号だけが表示され、管理画面のプロフィール保存は「column not found」で失敗します。

-- 1. プロフィール列（選手・マネージャー共通。players.position は既存の列を使う）
alter table public.players
  add column if not exists throws_bats text,
  add column if not exists sub_positions text,
  add column if not exists role text,
  add column if not exists staff_role text,
  add column if not exists history text,
  add column if not exists pr text,
  add column if not exists intro text,
  add column if not exists photo_url text,
  add column if not exists profile_url text,
  add column if not exists in_directory boolean not null default true;

alter table public.managers
  add column if not exists throws_bats text,
  add column if not exists position text,
  add column if not exists sub_positions text,
  add column if not exists role text,
  add column if not exists staff_role text,
  add column if not exists history text,
  add column if not exists pr text,
  add column if not exists intro text,
  add column if not exists photo_url text,
  add column if not exists profile_url text,
  add column if not exists in_directory boolean not null default true;

-- 2. 写真アップロード用の Storage バケット（閲覧は誰でも、アップロード・削除はログイン中の管理者のみ）
insert into storage.buckets (id, name, public)
values ('player-photos', 'player-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "player_photos_public_read" on storage.objects;
create policy "player_photos_public_read" on storage.objects
  for select using (bucket_id = 'player-photos');

drop policy if exists "player_photos_authenticated_write" on storage.objects;
create policy "player_photos_authenticated_write" on storage.objects
  for all to authenticated
  using (bucket_id = 'player-photos') with check (bucket_id = 'player-photos');

-- 3. 旧サイトのスタッフのうち、マネージャーに未登録の人を追加
insert into public.managers (name)
select v.name from (values ('谷本'), ('森'), ('富井'), ('古川'), ('辰馬'), ('秋山'), ('鈴木')) as v(name)
where not exists (select 1 from public.managers m where m.name = v.name);

-- 4. 選手の名鑑データ（背番号で突き合わせ）
update public.players set throws_bats = '右投 / 右打', position = '捕手', sub_positions = '投手 / 内野手', role = '用具 / 20期 / バスケットボール部', staff_role = null, history = '岸谷ニューフレンズ（4ヶ月）', pr = '最多セーブ(23,24,25)。年間最優秀選手(22)。', photo_url = '/roster/player-1.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/422084' where number = 1;  -- 渡部
update public.players set throws_bats = '右投 / 右打', position = '内野手', sub_positions = '外野手', role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/player-2.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/422086' where number = 2;  -- 原田
update public.players set throws_bats = '右投 / 右打', position = '投手', sub_positions = '内野手 / 外野手', role = '副キャプテン / 会計 / 20期 / バスケットボール部、ビーチバレー部', staff_role = null, history = '台谷戸ブルーファイターズ(3年)', pr = '最多勝利投手(21)、最多セーブ(21,25)、最多投球回(22)、最高勝率(23,24)最優秀防御率(24)。最多本塁打(23)、最多打点(24)。小雀杯MVP(21)', photo_url = '/roster/player-3.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/422081' where number = 3;  -- 高根沢
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/player-4.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/422088' where number = 4;  -- 熊倉
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = '投手 / 捕手 / 内野手', role = '主務 / 渉外 / 20期 / ハンドボール部', staff_role = null, history = '高砂エンゼルス（4年）', pr = '首位打者(21,23,25)、最多本塁打(24)、最多打点(21)、最高出塁率(22,23,25)、最多盗塁(23,24,25)。', photo_url = '/roster/player-5.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/422079' where number = 5;  -- 伊藤
update public.players set throws_bats = '右投 / 右打', position = '内野手', sub_positions = '捕手', role = '20期 / ハンドボール部', staff_role = null, history = '根岸ハリケーンズ(3年)', pr = '谷本賞(23)、GG(24)', photo_url = '/roster/player-6.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/422083' where number = 6;  -- 和田
update public.players set throws_bats = '左投 / 左打', position = '外野手', sub_positions = null, role = '20期 / バスケットボール部', staff_role = null, history = null, pr = null, photo_url = '/roster/player-7.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/469478' where number = 7;  -- 三浦日
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = '広報 / 20期 / 演劇部', staff_role = null, history = null, pr = null, photo_url = '/roster/player-8.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/422082' where number = 8;  -- 中島
update public.players set throws_bats = '右投 / 右打', position = '内野手', sub_positions = '投手', role = '用具 / 20期 / ハンドボール部', staff_role = null, history = '仁王ジャイアンツ（1年）→Central Technical School（カナダ・トロント）→軟式野球サークルベアーズ', pr = '小雀杯MVP(22)', photo_url = '/roster/player-9.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/422085' where number = 9;  -- 岩佐
update public.players set throws_bats = '右投 / 右打', position = '投手', sub_positions = '内野手', role = 'データ / 22期 / ハンドボール部', staff_role = null, history = '横浜ホエールズ（3年）→軟式野球サークルchuyans', pr = '最多勝利投手(23,24,25)、最優秀防御率(23,25)、最多奪三振(23,24,25)最高勝率投手(25)。最多本塁打(23,24,25)、最多打点(22,23,25)、最多安打(23,25)。最優秀選手(23)。', photo_url = '/roster/player-10.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/427097' where number = 10;  -- 後藤
update public.players set throws_bats = '右投 / 右打', position = '投手', sub_positions = '捕手 / 内野手', role = 'キャプテン / 動画班 / 20期 / ハンドボール部', staff_role = null, history = null, pr = '最多勝利投手(21)、最優秀防御率(21)、最多奪三振(21)、最高奪三振率(22)。首位打者(22)、最多本塁打(22)、最多安打(22)。年間最優秀選手(21)。', photo_url = '/roster/player-11.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/422080' where number = 11;  -- 鶴岡
update public.players set throws_bats = '右投 / 右打', position = '内野手', sub_positions = '外野手', role = null, staff_role = null, history = null, pr = '新人王(21)', photo_url = '/roster/player-12.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/426757' where number = 12;  -- 鈴木裕
update public.players set throws_bats = '右投 / 左打', position = '外野手', sub_positions = '内野手', role = '21期代表', staff_role = null, history = null, pr = null, photo_url = '/roster/player-13.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/422087' where number = 13;  -- 奥村
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = '20期 / ラグビー部', staff_role = null, history = null, pr = '新人王(23)', photo_url = '/roster/player-14.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/468042' where number = 14;  -- 内藤
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = '新人王(24)、ベストプレイバック(24)', photo_url = '/roster/player-15.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/517309' where number = 15;  -- 高宮
update public.players set throws_bats = '右投 / 左打', position = '外野手', sub_positions = null, role = '22期 / ハンドボール部', staff_role = null, history = null, pr = null, photo_url = '/roster/player-17.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/426756' where number = 17;  -- 小原
update public.players set throws_bats = '右投 / 右打', position = '投手', sub_positions = '内野手 / 外野手', role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/player-18.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/439591' where number = 18;  -- 深谷
update public.players set throws_bats = '右投 / 右打', position = '投手', sub_positions = '内野手 / 外野手', role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/425489' where number = 19;  -- 松村
update public.players set throws_bats = '右投 / 右打', position = '内野手', sub_positions = '外野手', role = '23期 / テニス部', staff_role = null, history = '野庭日限フェニックス(2.5年)', pr = null, photo_url = '/roster/player-21.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/440684' where number = 21;  -- 麻妻
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/player-23.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/468668' where number = 23;  -- ジョナ
update public.players set throws_bats = '右投 / 右打', position = '内野手', sub_positions = '外野手', role = '24期 / バスケットボール部', staff_role = null, history = '天神少年野球団(3年)', pr = '谷本賞(22)', photo_url = '/roster/player-24.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/436192' where number = 24;  -- 矢澤
update public.players set throws_bats = '右投 / 左打', position = '投手', sub_positions = '内野手 / 外野手', role = null, staff_role = null, history = null, pr = '最多勝投手(22)、最優秀防御率(22)', photo_url = '/roster/player-25.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/439590' where number = 25;  -- 田所
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/498608' where number = 26;  -- 吉田
update public.players set throws_bats = '右投 / 右打', position = '内野手', sub_positions = '投手', role = '25期 / バレーボール部', staff_role = null, history = null, pr = 'GG(23)、小雀杯MVP(23)', photo_url = '/roster/player-27.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/469477' where number = 27;  -- 漆原
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/player-28.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/452371' where number = 28;  -- 漆間
update public.players set throws_bats = '右投 / 右打', position = '内野手', sub_positions = '投手', role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/player-30.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/506855' where number = 30;  -- 橋爪
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = '内野手', role = '用具 / 21期 / バドミントン部', staff_role = null, history = null, pr = '首位打者(24)、最多安打(24,25)、最高出塁率(24)。新人王(22)、最優秀選手(24)', photo_url = '/roster/player-31.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/452379' where number = 31;  -- 小澤
update public.players set throws_bats = '右投 / 左打', position = '内野手', sub_positions = '外野手', role = null, staff_role = null, history = null, pr = '最多盗塁(25)。小雀杯MVP(24)', photo_url = '/roster/player-33.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/476713' where number = 33;  -- 林
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/590068' where number = 40;  -- 黒木
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = '23期 / テニス部', staff_role = null, history = null, pr = '最多盗塁(22)', photo_url = '/roster/player-55.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/422090' where number = 55;  -- 三浦貴
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = '20期 / ハンドボール部', staff_role = null, history = null, pr = null, photo_url = '/roster/player-56.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/479628' where number = 56;  -- 冨澤
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = '23期 / ラグビー部', staff_role = null, history = 'ISGファイアーズ(3年)', pr = null, photo_url = '/roster/player-61.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/471058' where number = 61;  -- 松岡
update public.players set throws_bats = '右投 / 左打', position = '外野手', sub_positions = null, role = '25期 / バレーボール部', staff_role = null, history = null, pr = null, photo_url = '/roster/player-66.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/476714' where number = 66;  -- 根本
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/player-96.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/506863' where number = 96;  -- 黒岩
update public.players set throws_bats = '右投 / 左打', position = '内野手', sub_positions = null, role = '28期 / ハンドボール部', staff_role = null, history = '鵠洋パイレーツ（6年）', pr = null, photo_url = '/roster/player-99.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/476715' where number = 99;  -- 高松
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/506856' where number = 101;  -- 官野
update public.players set throws_bats = '右投 / 右打', position = '内野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/471611' where number = 102;  -- 桝田
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/572508' where number = 103;  -- 太田
update public.players set throws_bats = '右投 / 右打', position = '内野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/player-104.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/468670' where number = 104;  -- 高橋
update public.players set throws_bats = '右投 / 右打', position = '内野手', sub_positions = '外野手', role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/player-105.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/439589' where number = 105;  -- 高根沢達
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/469479' where number = 106;  -- 平田
update public.players set throws_bats = '右投 / 左打', position = '内野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/474243' where number = 107;  -- 武市
update public.players set throws_bats = '右投 / 左打', position = '内野手', sub_positions = '外野手', role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/469955' where number = 108;  -- 鈴鹿
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/469559' where number = 109;  -- 簡牛
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/598082' where number = 110;  -- 渡辺
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = '19期 / ハンドボール部', staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/479627' where number = 111;  -- 渡辺
update public.players set throws_bats = '右投 / 両打', position = '投手', sub_positions = '内野手', role = '25期 / テニス部', staff_role = null, history = '座間パワーズ(6年)', pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/479626' where number = 112;  -- 木村
update public.players set throws_bats = '左投 / 左打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/471612' where number = 113;  -- 保科
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/505336' where number = 114;  -- 張
update public.players set throws_bats = '左投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/505337' where number = 115;  -- 五味
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = '22期', pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/523310' where number = 116;  -- 水野
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/541292' where number = 117;  -- 羽賀
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/584905' where number = 118;  -- 岡本
update public.players set throws_bats = '右投 / 右打', position = '外野手', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/584908' where number = 119;  -- 蛯原
update public.players set throws_bats = '右投 / 右打', position = '捕手', sub_positions = '内野手', role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/488247' where number = 310;  -- 齋藤

-- 旧背番号の #100 松岡は #61 と同一人物なので名鑑に出さない
update public.players set in_directory = false where number = 100;

-- 5. スタッフの名鑑データ（名前で突き合わせ）
update public.managers set throws_bats = '右投 / 右打', position = 'スタッフ', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/manager-1.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/504545' where name = '谷本';
update public.managers set throws_bats = '右投 / 右打', position = 'スタッフ', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/504544' where name = '森';
update public.managers set throws_bats = '右投 / 左打', position = 'スタッフ', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/manager-3.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/504546' where name = '富井';
update public.managers set throws_bats = '右投 / 右打', position = 'スタッフ', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/517310' where name = '古川';
update public.managers set throws_bats = '右投 / 右打', position = 'スタッフ', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/517311' where name = '辰馬';
update public.managers set throws_bats = '右投 / 右打', position = 'スタッフ', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = null, profile_url = 'https://teams.one/teams/kkgunite/player/584909' where name = '秋山';
update public.managers set throws_bats = '右投 / 右打', position = 'スタッフ', sub_positions = null, role = null, staff_role = null, history = null, pr = null, photo_url = '/roster/manager-7.jpg', profile_url = 'https://teams.one/teams/kkgunite/player/504547' where name = '鈴木';
