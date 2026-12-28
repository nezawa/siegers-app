'use client'

import { Fragment, useState } from 'react'
import { fmtDate, tdCls, thCls } from './recordsStyle'

export type AchievedRow = {
  id: string
  title: string
  playerId: string
  name: string
  gameId: string
  date: string
  opponent: string | null
  nth: number
  gamesPlayed: number
  speedRank: number | null // 出場試合数の少なさの順位（比べない記録は null）
}

const topCls = ' font-bold text-red-600'

// タップした記録より前に、同じ記録を達成した人。上の一覧と同じく達成日の新しい順。
// 速さの順位は、タップした行と見比べられるように「タップした人を含めた中での順位」に付け直す
function pastOf(row: AchievedRow, all: AchievedRow[]): AchievedRow[] {
  const past = all.filter(a => a.title === row.title && a.nth < row.nth)
  const group = [...past, row]
  return past
    .map(a => ({
      ...a,
      speedRank: a.speedRank === null ? null : group.filter(b => b.gamesPlayed < a.gamesPlayed).length + 1,
    }))
    .sort((a, b) => b.date.localeCompare(a.date) || b.nth - a.nth)
}

function Chevron({ open, className }: { open: boolean; className: string }) {
  return (
    <svg
      viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden
      className={`h-3.5 w-3.5 text-gray-400 transition-transform${open ? ' rotate-180' : ''} ${className}`}
    >
      <path d="M5 7.5l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Cells({ a }: { a: AchievedRow }) {
  return (
    <>
      <td className={tdCls}>{fmtDate(a.date)}</td>
      <td className={tdCls}>{a.opponent ?? '-'}</td>
      {/* 初めての達成（1人目）は赤で目立たせる */}
      <td className={`${tdCls}${a.nth === 1 ? topCls : ''}`}>{a.nth}人目</td>
      <td className={tdCls}>{a.gamesPlayed}</td>
      {/* 達成順の人数の中で、何番目に少ない出場試合数で達成したか */}
      <td className={`${tdCls}${a.speedRank === 1 ? topCls : ''}`}>
        {a.speedRank === null ? '-' : `${a.speedRank}番目`}
      </td>
      <td className={`${tdCls} font-bold`}>{a.name}</td>
    </>
  )
}

// スマホの2行目。1番目は「最速達成」と常に出し、2番目以降は行を開いたとき（showRank）だけ出す
function MobileDetail({ a, showRank }: { a: AchievedRow; showRank: boolean }) {
  return (
    <div className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
      <span className="tabular-nums text-gray-700">{fmtDate(a.date)}</span>
      <span className="text-gray-500">vs {a.opponent ?? '-'}</span>
      <span className="text-gray-400">· {a.gamesPlayed}試合目</span>
      {a.speedRank === 1 && <span className="font-bold text-red-600">最速達成</span>}
      {showRank && a.speedRank !== null && a.speedRank > 1 && (
        <span className="text-gray-500">{a.speedRank}番目の速さ</span>
      )}
    </div>
  )
}

// 達成済みの記録。行をタップすると、それより前に同じ記録を達成した人の行がすぐ下に開く。
// 1人目の記録は過去の達成者がいないので開かない
export default function AchievedTable({ rows, all }: { rows: AchievedRow[]; all: AchievedRow[] }) {
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set())
  const toggle = (id: string) =>
    setOpenIds(prev => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <>
      <div className="hidden overflow-x-auto rounded-xl ring-1 ring-gray-900/5 sm:block">
        <table className="w-full min-w-[700px] table-fixed border-collapse text-sm">
          <thead className="bg-band">
            <tr>
              <th className={thCls}>記録</th>
              <th className={thCls}>達成日</th>
              <th className={thCls}>対戦相手</th>
              <th className={thCls}>達成順</th>
              <th className={thCls}>出場試合数</th>
              <th className={thCls}>達成の速さ</th>
              <th className={thCls}>氏名</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((a, i) => {
              const canOpen = a.nth > 1
              const open = canOpen && openIds.has(a.id)
              // 開いた行が間に入っても縞模様がずれないよう、odd/even ではなく番号で色を決める
              const bg = open ? 'bg-blue-50' : `${i % 2 === 0 ? 'bg-white' : 'bg-slate-50'} hover:bg-blue-50`
              return (
                <Fragment key={a.id}>
                  <tr
                    onClick={canOpen ? () => toggle(a.id) : undefined}
                    className={`${bg} transition-colors${canOpen ? ' cursor-pointer' : ''}`}
                  >
                    <td className={`${tdCls} font-extrabold text-blue-950`}>
                      {canOpen ? (
                        // クリックは行全体で受ける（ボタンはキーボード操作と読み上げのため）
                        <button type="button" aria-expanded={open} className="relative cursor-pointer">
                          {a.title}
                          <Chevron open={open} className="absolute left-full top-1/2 ml-1 -translate-y-1/2" />
                        </button>
                      ) : a.title}
                    </td>
                    <Cells a={a} />
                  </tr>
                  {open && pastOf(a, all).map(p => (
                    <tr key={p.id} className="bg-blue-50/50 text-gray-600">
                      <td className={`${tdCls} text-gray-400`}>{p.title}</td>
                      <Cells a={p} />
                    </tr>
                  ))}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* スマホ: 1件2行のリスト */}
      <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl ring-1 ring-gray-900/5 sm:hidden">
        {rows.map(a => {
          const canOpen = a.nth > 1
          const open = canOpen && openIds.has(a.id)
          const summary = (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <span className="flex items-baseline gap-2">
                  <span className="font-extrabold text-blue-950">{a.title}</span>
                  <span className="text-sm font-bold">{a.name}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <span className={`text-sm${a.nth === 1 ? topCls : ' text-gray-500'}`}>{a.nth}人目</span>
                  {/* 開けない行も同じ幅を空けて「◯人目」の位置を揃える */}
                  <Chevron open={open} className={canOpen ? '' : 'invisible'} />
                </span>
              </div>
              <MobileDetail a={a} showRank={open} />
            </>
          )
          return (
            <li key={a.id}>
              {canOpen ? (
                <button
                  type="button" aria-expanded={open} onClick={() => toggle(a.id)}
                  className={`block w-full px-4 py-3 text-left${open ? ' bg-blue-50' : ''}`}
                >
                  {summary}
                </button>
              ) : (
                <div className="px-4 py-3">{summary}</div>
              )}
              {open && (
                <ul className="divide-y divide-gray-100 border-t border-gray-100 bg-blue-50/50 pl-4">
                  {pastOf(a, all).map(p => (
                    <li key={p.id} className="py-2.5 pr-4">
                      <div className="flex items-baseline justify-between gap-3 pr-[1.125rem] text-sm">
                        <span className="font-bold">{p.name}</span>
                        <span className={`shrink-0${p.nth === 1 ? topCls : ' text-gray-500'}`}>{p.nth}人目</span>
                      </div>
                      <MobileDetail a={p} showRank />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
