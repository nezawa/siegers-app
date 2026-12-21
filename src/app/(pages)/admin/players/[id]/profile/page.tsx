import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ProfileEditor from '../../../ProfileEditor'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: '名鑑プロフィール編集' }

export default async function PlayerProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: player } = await supabase.from('players').select('*').eq('id', id).single()
  if (!player) notFound()

  const label = player.number != null ? `#${player.number} ${player.name}` : player.name
  return (
    <ProfileEditor
      table="players"
      id={id}
      name={label}
      initial={player}
      backHref="/admin/players"
      fileName={player.number != null ? `player-${player.number}` : `player-${id}`}
    />
  )
}
