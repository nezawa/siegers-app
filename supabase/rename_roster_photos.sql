-- 選手名鑑の写真ファイル名を、連番（img-1.jpg）から背番号・スタッフ番号入りに変えたので、photo_url を付け替える
--
-- 選手は public/roster/player-背番号.jpg、スタッフは public/roster/manager-番号.jpg。
-- 新しく入った人の写真を追加・差し替えるときに、どのファイルが誰か分かるようにするため。
-- 選手は背番号から作り直すので、旧ファイル名（/roster/img-*）を指している行だけを書き換える。
-- 管理画面からアップロードした写真（Storage の URL）には触らない。何度実行しても同じ結果になる。
--
-- 適用方法: Supabase Dashboard → SQL Editor でこのファイルの内容を実行する。
-- ※ add_player_profiles.sql を古いファイル名のまま実行済みの場合だけ必要。
--   実行するまで、名鑑と選手詳細の写真が表示されず頭文字になります。

update public.players
set photo_url = '/roster/player-' || number || '.jpg'
where photo_url like '/roster/img-%';

update public.managers set photo_url = '/roster/manager-1.jpg' where photo_url = '/roster/img-35.jpg';  -- 谷本
update public.managers set photo_url = '/roster/manager-3.jpg' where photo_url = '/roster/img-36.jpg';  -- 富井
update public.managers set photo_url = '/roster/manager-7.jpg' where photo_url = '/roster/img-37.jpg';  -- 鈴木
