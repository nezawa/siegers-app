import type { Profile } from '@/types'

// 名鑑プロフィールの項目（表示順）。選手詳細の表示と管理画面の編集フォームで共通に使う
export const PROFILE_FIELDS: { key: Exclude<keyof Profile, 'photo_url' | 'profile_url' | 'in_directory'>; label: string; multiline?: boolean }[] = [
  { key: 'throws_bats', label: '投打' },
  { key: 'position', label: '主な守備位置' },
  { key: 'sub_positions', label: 'その他の守備位置' },
  { key: 'role', label: '役職・出身' },
  { key: 'staff_role', label: 'スタッフの役職' },
  { key: 'history', label: '球歴', multiline: true },
  { key: 'pr', label: 'PR・受賞歴', multiline: true },
  { key: 'intro', label: 'チームから', multiline: true },
]

// 写真アップロード先（supabase/add_player_profiles.sql で作成）
export const PHOTO_BUCKET = 'player-photos'
