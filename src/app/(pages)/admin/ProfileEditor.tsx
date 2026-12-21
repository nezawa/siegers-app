'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { errorMessage } from '@/lib/errorMessage'
import Portrait from '@/components/Portrait'
import { PHOTO_BUCKET, PROFILE_FIELDS } from '@/lib/profile'
import type { Profile } from '@/types'

type TextKey = (typeof PROFILE_FIELDS)[number]['key'] | 'profile_url'

// 写真は中央を正方形に切り抜き、400px の JPEG に縮めてからアップロードする（スマホ写真が数MBあるため）
async function toSquareJpeg(file: File, size = 400): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  canvas.getContext('2d')!.drawImage(
    bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size,
  )
  return new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('画像の変換に失敗しました'))), 'image/jpeg', 0.85),
  )
}

// 選手・マネージャー共通の名鑑プロフィール編集フォーム
export default function ProfileEditor({
  table,
  id,
  name,
  initial,
  backHref,
  fileName,
}: {
  table: 'players' | 'managers'
  id: string
  /** アップロード写真のファイル名の頭（player-背番号 など）。Storage のキーは英数字のみ可なので名前は使わない */
  fileName: string
  name: string
  initial: Profile
  backHref: string
}) {
  const router = useRouter()
  const [values, setValues] = useState<Record<TextKey, string>>(() => {
    const v = {} as Record<TextKey, string>
    for (const f of PROFILE_FIELDS) v[f.key] = initial[f.key] ?? ''
    v.profile_url = initial.profile_url ?? ''
    return v
  })
  const [inDirectory, setInDirectory] = useState(initial.in_directory !== false)
  const [photoUrl, setPhotoUrl] = useState(initial.photo_url ?? null)
  const [photoFile, setPhotoFile] = useState<Blob | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    setError('')
    try {
      const blob = await toSquareJpeg(file)
      setPhotoFile(blob)
      setPreview(URL.createObjectURL(blob))
    } catch (err: unknown) {
      setError(`写真を読み込めませんでした: ${errorMessage(err)}`)
    }
  }

  const removePhoto = () => {
    setPhotoFile(null)
    setPreview(null)
    setPhotoUrl(null)
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const supabase = createClient()
      let nextPhotoUrl = photoUrl
      if (photoFile) {
        // 同じ名前で上書きするとブラウザや CDN に古い写真が残るので、毎回別の名前にする
        const path = `${table}/${fileName}-${Date.now()}.jpg`
        const { error: upErr } = await supabase.storage.from(PHOTO_BUCKET).upload(path, photoFile, { contentType: 'image/jpeg' })
        if (upErr) throw upErr
        nextPhotoUrl = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl
      }
      const row: Record<string, string | boolean | null> = { photo_url: nextPhotoUrl, in_directory: inDirectory }
      for (const [k, v] of Object.entries(values)) row[k] = v.trim() === '' ? null : v.trim()
      const { error: err } = await supabase.from(table).update(row).eq('id', id)
      if (err) throw err
      router.push(backHref)
      router.refresh()
    } catch (err: unknown) {
      setError(`保存に失敗しました: ${errorMessage(err)}`)
      setLoading(false)
    }
  }

  const inputCls =
    'w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm shadow-sm transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30'

  return (
    <form onSubmit={save} className="mx-auto max-w-2xl">
      <h1 className="mb-6 flex items-center gap-2.5 text-2xl font-bold text-gray-900">
        <span className="inline-block h-6 w-1.5 rounded-full bg-band" />
        {name} の名鑑プロフィール
      </h1>

      {error && <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>}

      <div className="space-y-5 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-900/5">
        <div className="flex items-center gap-4">
          <Portrait src={preview ?? photoUrl} name={name} className="h-24 w-24 rounded-2xl text-3xl" sizes="96px" />
          <div className="flex flex-col gap-2">
            <label className="press cursor-pointer rounded-xl bg-white px-4 py-2 text-center text-sm font-bold text-blue-800 shadow-sm ring-1 ring-blue-200 transition-all hover:bg-blue-50">
              写真を選ぶ
              <input type="file" accept="image/*" className="hidden" onChange={e => pickPhoto(e.target.files?.[0])} />
            </label>
            {(preview || photoUrl) && (
              <button type="button" onClick={removePhoto} className="text-sm text-gray-500 hover:text-red-600">
                写真を外す
              </button>
            )}
          </div>
        </div>

        {PROFILE_FIELDS.map(f => (
          <label key={f.key} className="block">
            <span className="mb-1.5 block text-sm font-medium text-gray-700">{f.label}</span>
            {f.multiline ? (
              <textarea rows={3} value={values[f.key]} className={inputCls}
                onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))} />
            ) : (
              <input type="text" value={values[f.key]} className={inputCls}
                onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))} />
            )}
          </label>
        ))}

        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-gray-700">teams の紹介ページ URL</span>
          <input type="url" value={values.profile_url} className={inputCls} placeholder="https://teams.one/..."
            onChange={e => setValues(v => ({ ...v, profile_url: e.target.value }))} />
        </label>

        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={inDirectory} onChange={e => setInDirectory(e.target.checked)} className="h-4 w-4" />
          選手名鑑に表示する
        </label>
      </div>

      <div className="mt-6 flex gap-3">
        <button type="submit" disabled={loading}
          className="press flex-1 rounded-xl bg-band py-3 font-bold text-white shadow-md shadow-blue-950/20 transition-all hover:opacity-85 hover:shadow-lg disabled:opacity-50">
          {loading ? '保存中...' : '保存'}
        </button>
        <Link href={backHref}
          className="press rounded-xl bg-white px-6 py-3 font-medium text-gray-600 ring-1 ring-gray-300 transition-all hover:bg-gray-50">
          戻る
        </Link>
      </div>
    </form>
  )
}
