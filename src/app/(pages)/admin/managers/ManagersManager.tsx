'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Manager } from '@/types'
import DeleteManagerButton from './DeleteManagerButton'

export default function ManagersManager({ managers }: { managers: Manager[] }) {
  const router = useRouter()
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [drafts, setDrafts] = useState<Record<string, string>>({})

  const startEdit = () => {
    const init: Record<string, string> = {}
    for (const m of managers) init[m.id] = m.name
    setDrafts(init)
    setError('')
    setEditing(true)
  }

  const cancel = () => {
    setEditing(false)
    setError('')
  }

  const save = async () => {
    // 名前の必須チェック
    for (const m of managers) {
      if (!drafts[m.id]?.trim()) {
        setError(`「${m.name}」の名前が空です`)
        return
      }
    }

    setLoading(true)
    setError('')
    const supabase = createClient()

    const changed = managers.filter(m => drafts[m.id].trim() !== m.name)

    const results = await Promise.all(
      changed.map(m =>
        supabase.from('managers').update({ name: drafts[m.id].trim() }).eq('id', m.id)
      )
    )

    if (results.some(r => r.error)) {
      setError('保存に失敗しました')
      setLoading(false)
      return
    }

    setLoading(false)
    setEditing(false)
    router.refresh()
  }

  const inputCls =
    'rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm shadow-sm transition focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40'

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-gray-900">
          <span className="inline-block h-6 w-1.5 rounded-full bg-band" />
          マネージャー管理
        </h1>
        <div className="flex items-center gap-3">
          {editing ? (
            <>
              <button onClick={save} disabled={loading}
                className="press rounded-xl bg-band px-4 py-2 text-sm font-bold text-white shadow-md shadow-blue-950/20 transition-all hover:opacity-85 disabled:opacity-50">
                {loading ? '保存中...' : '保存'}
              </button>
              <button onClick={cancel} disabled={loading}
                className="rounded-xl bg-white px-4 py-2 text-sm font-medium text-gray-600 ring-1 ring-gray-300 transition-all hover:bg-gray-50 disabled:opacity-50">
                キャンセル
              </button>
            </>
          ) : (
            <button onClick={startEdit} disabled={managers.length === 0}
              className="rounded-xl bg-white px-4 py-2 text-sm font-bold text-blue-800 ring-1 ring-blue-200 shadow-sm transition-all hover:bg-blue-50 hover:ring-blue-300 disabled:opacity-40">
              編集
            </button>
          )}
          <Link href="/admin/managers/new"
            className="rounded-xl bg-band px-4 py-2 text-sm font-bold text-white shadow-md shadow-blue-950/20 transition-all hover:opacity-85 hover:shadow-lg">
            + マネージャーを追加
          </Link>
        </div>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 ring-1 ring-red-200">{error}</p>
      )}

      {managers.length === 0 ? (
        <div className="rounded-2xl bg-white py-16 text-center text-gray-400 shadow-sm ring-1 ring-gray-900/5">
          マネージャーが登録されていません
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-900/5">
          <table className="w-full">
            <thead className="bg-band">
              <tr>
                <th className="text-left px-6 py-3 text-xs font-semibold text-white">名前</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-white">備考</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {managers.map(manager => (
                <tr key={manager.id} className={editing ? 'bg-blue-50/40' : 'odd:bg-white even:bg-slate-50 hover:bg-blue-50 transition-colors'}>
                  {editing ? (
                    <td className="px-6 py-4" colSpan={2}>
                      <input type="text" value={drafts[manager.id] ?? ''}
                        onChange={e => setDrafts(d => ({ ...d, [manager.id]: e.target.value }))}
                        className={`${inputCls} w-full max-w-xs`} placeholder="名前" />
                    </td>
                  ) : (
                    <>
                      <td className="px-6 py-4 font-bold text-gray-900">{manager.name}</td>
                      <td className="px-6 py-4 text-gray-500 text-sm">{manager.notes ?? '-'}</td>
                    </>
                  )}
                  <td className="px-6 py-4 text-right">
                    {!editing && (
                      <div className="flex items-center justify-end">
                        <Link href={`/admin/managers/${manager.id}/profile`}
                        className="mr-3 rounded-lg px-2.5 py-1 text-sm font-medium text-blue-700 ring-1 ring-blue-200 transition-colors hover:bg-blue-50">
                        名鑑
                      </Link>
                        <DeleteManagerButton id={manager.id} name={manager.name} />
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
