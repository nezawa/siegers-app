// 選手名鑑のプロフィール（players / managers 共通。supabase/add_player_profiles.sql）。
// SQL 未実行の環境では列が無いので、すべて省略可能として扱う
export type Profile = {
  throws_bats?: string | null    // 投打（例: 右投 / 右打）
  position?: string | null       // 主な守備位置（投手・捕手・内野手・外野手・スタッフ）
  sub_positions?: string | null  // その他の守備位置
  role?: string | null           // 役職・出身（例: 副キャプテン / 20期 / バスケットボール部）
  staff_role?: string | null     // スタッフの役職
  history?: string | null        // 球歴
  pr?: string | null             // PR・受賞歴
  intro?: string | null          // チームからの紹介
  photo_url?: string | null      // /roster/… または Storage(player-photos) の URL
  profile_url?: string | null    // teams の選手紹介ページ
  in_directory?: boolean         // false なら名鑑に出さない
}

export type Player = Profile & {
  id: string
  name: string
  number: number | null
  position: string | null
  is_pitcher: boolean
  notes: string | null
  created_at: string
}

// マネージャー。試合成績の対象にしないため players とは別テーブル。
// 試合ごとの出席は game_managers（game_id, manager_id）に持つ（詳細は supabase/add_managers.sql）
export type Manager = Profile & {
  id: string
  name: string
  notes: string | null
  created_at: string
}

export type Game = {
  id: string
  date: string
  start_time: string | null
  opponent: string
  venue: string | null
  tournament: string | null
  score_us: number
  score_them: number
  // O = その他（中止・没収試合など。勝敗には数えないが試合数には含める）
  result: 'W' | 'L' | 'D' | 'O' | null
  notes: string | null
  innings_us: number[] | null
  innings_them: number[] | null
  is_home: boolean
  game_type: 'official' | 'practice' | 'other' | null
  created_at: string
  // 新規登録・編集のたびにDBのトリガーで更新される（フッターの更新日時に使用）
  updated_at: string
}

// 大会マスタ（tournaments）のうち、入力フォーム・JSON登録で使う項目。
// game_type は「この大会の試合の既定の種別」で、null は未設定
export type TournamentOption = {
  name: string
  game_type: 'official' | 'practice' | 'other' | null
}

// 打順の代わりに記録する区分。PH = 代打 / PR = 代走
export type SubRole = 'PH' | 'PR'

export type BattingStat = {
  id: string
  game_id: string
  player_id: string
  batting_order: number | null
  sub_role: SubRole | null
  position: string | null
  ab: number
  hits: number
  doubles: number
  triples: number
  hr: number
  rbi: number
  runs: number
  bb: number
  k: number
  sb: number
  players?: Player
}

export type PitchingStat = {
  id: string
  game_id: string
  player_id: string
  is_win: boolean
  is_hold: boolean
  is_save: boolean
  is_loss: boolean
  ip: number
  pitch_count: number
  runs: number
  er: number
  is_cg: boolean
  is_sho: boolean
  hits_allowed: number
  hr_allowed: number
  k: number
  bb: number
  hbp: number
  balk: number
  wp: number
  players?: Player
}

// News記事（テーブル名は blog_posts のまま。誰でも閲覧可・書き込みは管理者のみ。詳細は supabase/make_news_public.sql）
export type BlogPost = {
  id: string
  title: string
  body: string
  published_at: string
  // 任意入力の投稿者名。未入力なら null
  author: string | null
}
