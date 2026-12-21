import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import ProfileEditor from '../../../ProfileEditor'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: '名鑑プロフィール編集' }

export default async function ManagerProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: manager } = await supabase.from('managers').select('*').eq('id', id).single()
  if (!manager) notFound()

  // マネージャーには番号が無いので、アップロード写真は ID で区別する
  return (
    <ProfileEditor
      table="managers"
      id={id}
      name={manager.name}
      initial={manager}
      backHref="/admin/managers"
      fileName={`manager-${id}`}
    />
  )
}
