import type { SubRole } from '@/types'

// 打順の欄の表示。代打・代走の行は打順の数字の代わりに区分を出す
export const SUB_ROLE_LABEL: Record<SubRole, string> = { PH: '代打', PR: '代走' }

export const isSubRole = (v: unknown): v is SubRole => v === 'PH' || v === 'PR'

export function battingOrderLabel(row: Record<string, unknown>): string {
  if (isSubRole(row.sub_role)) return SUB_ROLE_LABEL[row.sub_role]
  return typeof row.batting_order === 'number' ? String(row.batting_order) : '-'
}
