import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import type { Manager, Player } from '@/types'
import Directory, { type DirectoryEntry } from './Directory'

export const metadata: Metadata = { title: '選手名鑑' }

export default async function AboutPage() {
  const supabase = await createClient()
  const [{ data: players }, { data: managers }] = await Promise.all([
    supabase.from('players').select('*').order('number'),
    supabase.from('managers').select('*').order('created_at'),
  ])

  // in_directory は SQL 未実行だと undefined なので、false のときだけ外す
  const entries: DirectoryEntry[] = [
    ...((players ?? []) as Player[])
      .filter(p => p.in_directory !== false)
      .map(p => ({ ...p, kind: 'player' as const })),
    ...((managers ?? []) as Manager[])
      .filter(m => m.in_directory !== false)
      .map(m => ({ ...m, number: null, position: m.position ?? 'スタッフ', kind: 'staff' as const })),
  ]

  return <Directory entries={entries} />
}
