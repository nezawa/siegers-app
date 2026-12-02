'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function NewManagerPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ name: '', notes: '' })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { error } = await supabase.from('managers').insert({
      name: form.name.trim(),
      notes: form.notes || null,
    })

    if (error) {
      setError('保存に失敗しました')
      setLoading(false)
      return
    }

    router.push('/admin/managers')
    router.refresh()
  }

  const inputCls = 'w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm shadow-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30'

  return (
    <div className="max-w-sm mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/managers" className="text-sm text-blue-700 transition-colors hover:text-blue-900 hover:underline">← マネージャー管理</Link>
        <h1 className="text-2xl font-bold text-gray-900">マネージャーを追加</h1>
      </div>

      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-900/5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">名前 *</label>
            <input type="text" required value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="山田 花子"
              className={inputCls} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">備考</label>
            <textarea rows={2} value={form.notes}
              onChange={e => setForm({ ...form, notes: e.target.value })}
              placeholder="スコアラーなど"
              className={inputCls} />
          </div>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 ring-1 ring-red-200">{error}</p>}
          <button type="submit" disabled={loading}
            className="w-full rounded-xl bg-band py-2.5 font-bold text-white shadow-md shadow-blue-950/20 transition-all hover:opacity-85 hover:shadow-lg disabled:opacity-50">
            {loading ? '保存中...' : '登録する'}
          </button>
        </form>
      </div>
    </div>
  )
}
