'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Player, Manager, TournamentOption } from '@/types'
import GameFormBase, { registerMasters, type GameSavePayload } from '../GameFormBase'

export default function GameForm({ players, managers, opponents, tournaments }: { players: Player[]; managers: Manager[]; opponents: string[]; tournaments: TournamentOption[] }) {
  const router = useRouter()

  const handleSave = async ({ game, batting, pitching, managerIds }: GameSavePayload) => {
    const supabase = createClient()

    const { data: created, error: gameError } = await supabase
      .from('games')
      .insert(game)
      .select()
      .single()
    if (gameError) throw gameError

    if (batting.length > 0) {
      const { error } = await supabase.from('batting_stats').insert(
        batting.map(r => ({ game_id: created.id, ...r }))
      )
      if (error) throw error
    }

    if (pitching.length > 0) {
      const { error } = await supabase.from('pitching_stats').insert(
        pitching.map(r => ({ game_id: created.id, ...r }))
      )
      if (error) throw error
    }

    if (managerIds.length > 0) {
      const { error } = await supabase.from('game_managers').insert(
        managerIds.map(manager_id => ({ game_id: created.id, manager_id }))
      )
      if (error) throw error
    }

    await registerMasters(supabase, game)
    router.push(`/games/${created.id}`)
    // ブラウザが覚えている一覧・成績ページを捨てて、登録した試合を反映させる
    router.refresh()
  }

  return (
    <GameFormBase
      players={players}
      managers={managers}
      opponents={opponents}
      tournaments={tournaments}
      submitLabel="試合結果を保存"
      onSave={handleSave}
    />
  )
}
