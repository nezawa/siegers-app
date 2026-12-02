'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function DeleteManagerButton({ id, name }: { id: string; name: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const handleDelete = async () => {
    setLoading(true)
    const supabase = createClient()

    // 試合の出席記録が残っているマネージャーは削除させない（DB の restrict 制約より先に分かりやすく止める）
    const { count } = await supabase
      .from('game_managers').select('game_id', { count: 'exact', head: true }).eq('manager_id', id)
    if ((count ?? 0) > 0) {
      alert(`「${name}」は試合の出席が登録されているため削除できません。\n先に該当試合の編集で出席を外してください。`)
      setLoading(false)
      return
    }

    if (!confirm(`「${name}」を削除しますか？`)) {
      setLoading(false)
      return
    }

    const { error } = await supabase.from('managers').delete().eq('id', id)
    if (error) {
      alert(`削除に失敗しました: ${error.message}`)
      setLoading(false)
      return
    }
    router.refresh()
  }

  return (
    <button onClick={handleDelete} disabled={loading}
      className="text-sm text-red-500 hover:text-red-700 transition-colors disabled:opacity-50">
      削除
    </button>
  )
}
