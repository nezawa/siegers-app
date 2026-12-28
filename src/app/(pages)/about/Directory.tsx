import Link from 'next/link'
import Portrait from '@/components/Portrait'
import type { Profile } from '@/types'

export type DirectoryEntry = Profile & {
  id: string
  name: string
  number: number | null
  kind: 'player' | 'staff'
}

// 選手名鑑。選手（背番号順）→スタッフの順に並べる
export default function Directory({ entries }: { entries: DirectoryEntry[] }) {
  return (
    <section>
      <h1 className="mb-5 flex items-center gap-2.5 text-2xl font-bold text-gray-900">
        <span className="inline-block h-6 w-1.5 rounded-full bg-band" />
        選手名鑑
      </h1>

      {entries.length === 0 ? (
        <div className="rounded-2xl bg-white py-16 text-center text-gray-400 shadow-sm ring-1 ring-gray-900/5">
          選手がいません
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {entries.map(e => <DirectoryCard key={`${e.kind}-${e.id}`} entry={e} />)}
        </div>
      )}
    </section>
  )
}

function DirectoryCard({ entry: e }: { entry: DirectoryEntry }) {
  const body = (
    // スマホは2列で幅が狭いので、写真を上・文字を下に縦積みにする
    <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:gap-3.5 sm:text-left">
      <Portrait
        src={e.photo_url}
        name={e.name}
        className="h-20 w-20 rounded-2xl text-3xl sm:h-16 sm:w-16 sm:text-2xl"
        sizes="80px"
      />
      <div className="w-full min-w-0 sm:w-auto">
        {/* 1行目: 守備位置（主な位置 → その他の位置）、2行目: 背番号と名前 */}
        <p className="break-keep text-xs text-gray-500">{[e.position, e.sub_positions].filter(Boolean).join(' / ')}</p>
        <p className="truncate text-lg font-bold text-gray-900">
          {e.number != null && <span className="mr-1.5 tabular-nums text-band">#{e.number}</span>}
          {e.name}
        </p>
        {e.throws_bats && <p className="text-xs text-gray-500">{e.throws_bats}</p>}
      </div>
    </div>
  )
  const cls = 'block rounded-2xl bg-white p-3 sm:p-4 shadow-sm ring-1 ring-gray-900/5'
  // 選手は成績・プロフィールの詳細ページへ。スタッフには詳細ページが無い
  return e.kind === 'player' ? (
    <Link href={`/players/${e.id}`} className={`${cls} press transition-all hover:shadow-md hover:ring-band/40`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}
