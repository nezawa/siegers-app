'use client'

import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Player, Manager, Game } from '@/types'
import GameFormBase, { registerMasters, type GameSavePayload } from '../../GameFormBase'

type Props = {
  game: Game
  existingBatting: Record<string, unknown>[]
  existingPitching: Record<string, unknown>[]
  existingManagerIds: string[]
  players: Player[]
  managers: Manager[]
  // 一覧の表示状態（year / page）。保存後の試合詳細に引き継ぐ
  listQuery?: string
}

export default function GameEditForm({ game, existingBatting, existingPitching, existingManagerIds, players, managers, listQuery }: Props) {
  const router = useRouter()

  const handleSave = async ({ game: fields, batting, pitching, managerIds }: GameSavePayload) => {
    const supabase = createClient()

    const { error: gameError } = await supabase
      .from('games')
      .update(fields)
      .eq('id', game.id)
    if (gameError) throw gameError

    // 既存成績の削除と再挿入を RPC で1トランザクションにまとめる
    // （途中で失敗しても全てロールバックされ、成績が消えたままにならない）
    const { error: statsError } = await supabase.rpc('replace_game_stats', {
      p_game_id: game.id,
      p_batting: batting,
      p_pitching: pitching,
    })
    if (statsError) throw statsError

    // マネージャーの出席は差分だけ反映する（全削除→再挿入にしないので、途中で失敗しても出席記録が消えない）
    const removed = existingManagerIds.filter(id => !managerIds.includes(id))
    if (removed.length > 0) {
      const { error } = await supabase.from('game_managers').delete().eq('game_id', game.id).in('manager_id', removed)
      if (error) throw error
    }
    const added = managerIds.filter(id => !existingManagerIds.includes(id))
    if (added.length > 0) {
      const { error } = await supabase.from('game_managers').upsert(
        added.map(manager_id => ({ game_id: game.id, manager_id })),
        { onConflict: 'game_id,manager_id', ignoreDuplicates: true }
      )
      if (error) throw error
    }

    await registerMasters(supabase, fields)
    router.push(listQuery ? `/games/${game.id}?${listQuery}` : `/games/${game.id}`)
    router.refresh()
  }

  return (
    <GameFormBase
      players={players}
      managers={managers}
      initialGame={game}
      initialBatting={existingBatting}
      initialPitching={existingPitching}
      initialManagerIds={existingManagerIds}
      submitLabel="変更を保存"
      onSave={handleSave}
    />
  )
}
