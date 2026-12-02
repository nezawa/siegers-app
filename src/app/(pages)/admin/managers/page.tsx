import { createClient } from '@/lib/supabase/server'
import ManagersManager from './ManagersManager'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'マネージャー管理' }

export default async function AdminManagersPage() {
  const supabase = await createClient()
  const { data: managers } = await supabase.from('managers').select('*').order('created_at')

  return <ManagersManager managers={managers ?? []} />
}
