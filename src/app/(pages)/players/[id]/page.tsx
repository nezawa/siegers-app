import { createClient } from '@/lib/supabase/server'
import { fetchStatsDataset } from '@/lib/statsDataset'
import { PROFILE_FIELDS } from '@/lib/profile'
import Portrait from '@/components/Portrait'
import { computeBatting, computePitching, withPitchingOnlyGames, type BattingTotals, type PitchingTotals } from '@/lib/stats'
import { battingRanks, pitchingRanks, type RankMap } from '@/lib/ranking'
import { rankBgClass } from '@/lib/rankStyle'
import { buildMilestones, MILESTONE_NEAR } from '@/lib/milestones'
import { buildCurrentStreaks } from '@/lib/streaks'
import { buildPlayerTitles, formatTitleYears } from '@/lib/titles'
import { WIN_PCT_MIN_WINS } from '@/lib/seasonRecords'
import RankLegend from '@/components/RankLegend'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'

// 表示列の定義。key を lib/ranking.ts の指標キーと揃えることで順位バッジと紐付ける
type Col<T> = { header: string; key: string; get: (t: T) => string | number; bold?: boolean }

const BATTING_COLS: Col<BattingTotals>[] = [
  { header: '試合数', key: 'games', get: t => t.games },
  { header: '打率', key: 'avg', get: t => t.avg, bold: true },
  { header: '打席', key: 'pa', get: t => t.pa },
  { header: '打数', key: 'ab', get: t => t.ab },
  { header: '安打', key: 'hits', get: t => t.hits },
  { header: '本塁打', key: 'hr', get: t => t.hr },
  { header: '打点', key: 'rbi', get: t => t.rbi },
  { header: '得点', key: 'runs', get: t => t.runs },
  { header: '盗塁', key: 'sb', get: t => t.sb },
  { header: '出塁率', key: 'obp', get: t => t.obp },
  { header: '長打率', key: 'slg', get: t => t.slg },
  { header: '得点圏打率', key: 'risp_avg', get: t => t.risp_avg },
  { header: 'OPS', key: 'ops', get: t => t.ops, bold: true },
  { header: 'ISO', key: 'iso', get: t => t.iso },
  { header: '二塁打', key: 'doubles', get: t => t.doubles },
  { header: '三塁打', key: 'triples', get: t => t.triples },
  { header: '塁打数', key: 'tb', get: t => t.tb },
  { header: '三振', key: 'k', get: t => t.k },
  { header: '三振率', key: 'k_rate', get: t => t.k_rate },
  { header: '四球', key: 'bb', get: t => t.bb },
  { header: '死球', key: 'hbp', get: t => t.hbp },
  { header: '犠打', key: 'sac_bunt', get: t => t.sac_bunt },
  { header: '犠飛', key: 'sac_fly', get: t => t.sac_fly },
  { header: '併殺打', key: 'gidp', get: t => t.gidp },
  { header: '敵失', key: 'reach_on_error', get: t => t.reach_on_error },
  { header: '失策', key: 'errors', get: t => t.errors },
  { header: '盗塁阻止', key: 'cs', get: t => t.cs },
]

const PITCHING_COLS: Col<PitchingTotals>[] = [
  { header: '登板', key: 'appearances', get: t => t.appearances },
  { header: '勝', key: 'wins', get: t => t.wins },
  { header: 'H', key: 'holds', get: t => t.holds },
  { header: 'S', key: 'saves', get: t => t.saves },
  { header: '敗', key: 'losses', get: t => t.losses },
  { header: '勝率', key: 'winPct', get: t => t.winPct, bold: true },
  { header: '防御率', key: 'era', get: t => t.era, bold: true },
  { header: '投球回', key: 'ip', get: t => t.ip },
  { header: '投球数', key: 'pitch_count', get: t => t.pitch_count },
  { header: '失点', key: 'runs', get: t => t.runs },
  { header: '自責点', key: 'er', get: t => t.er },
  { header: '完投', key: 'cg', get: t => t.cg },
  { header: '完封', key: 'sho', get: t => t.sho },
  { header: '被安打', key: 'hits_allowed', get: t => t.hits_allowed },
  { header: '被本塁打', key: 'hr_allowed', get: t => t.hr_allowed },
  { header: '奪三振', key: 'k', get: t => t.k },
  { header: '与四球', key: 'bb', get: t => t.bb },
  { header: '与死球', key: 'hbp', get: t => t.hbp },
  { header: 'ボーク', key: 'balk', get: t => t.balk },
  { header: '暴投', key: 'wp', get: t => t.wp },
  { header: '奪三振率', key: 'kRate', get: t => t.kRate },
  { header: '与四球率', key: 'bbRate', get: t => t.bbRate },
  { header: 'K-BB', key: 'kbb', get: t => t.kbb },
  { header: 'WHIP', key: 'whip', get: t => t.whip },
]

// 「もうすぐ達成」に出す最大件数（残りが MILESTONE_NEAR 以下のものを少ない順に）
const MILESTONE_COUNT = 3

const thCls ='px-3 py-2.5 font-semibold text-white text-center whitespace-nowrap text-xs'
const tdCls = 'px-3 py-3 text-center text-sm tabular-nums'

type StatRow<T> = { label: string; totals: T; ranks: RankMap }

function StatTable<T>({
  cols,
  yearRows,
  total,
}: {
  cols: Col<T>[]
  yearRows: StatRow<T>[]
  total: StatRow<T>
}) {
  const renderCells = (row: StatRow<T>) =>
    cols.map(col => {
      return (
        <td key={col.key} className={`${tdCls}${col.bold ? ' font-medium' : ''}${rankBgClass(row.ranks[col.key])}`}>
          {col.get(row.totals)}
        </td>
      )
    })

  return (
    <div className="bg-white rounded-2xl shadow-sm ring-1 ring-gray-900/5 overflow-x-auto">
      <table className="text-sm border-collapse">
        <thead className="bg-band">
          <tr>
            <th className="px-4 py-2.5 font-semibold text-white text-left whitespace-nowrap sticky left-0 bg-band text-xs">年度</th>
            {cols.map(col => (
              <th key={col.key} className={thCls}>{col.header}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {yearRows.map(row => (
            <tr key={row.label} className="odd:bg-white even:bg-slate-50 hover:bg-blue-50 transition-colors">
              <td className="px-4 py-3 font-bold sticky left-0 bg-inherit whitespace-nowrap tabular-nums">{row.label}</td>
              {renderCells(row)}
            </tr>
          ))}
          <tr className="bg-blue-50 font-semibold border-t-2 border-blue-200">
            <td className="px-4 py-3 sticky left-0 bg-blue-50 whitespace-nowrap text-sm font-bold text-blue-950">通算</td>
            {renderCells(total)}
          </tr>
        </tbody>
      </table>
    </div>
  )
}

// タブに「小雀シーガーズ | #18 山田太郎」のように選手名を出す
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data: player } = await supabase.from('players').select('name, number').eq('id', id).single()

  if (!player) return { title: '選手成績' }
  return { title: player.number != null ? `#${player.number} ${player.name}` : player.name }
}

export default async function PlayerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  // 順位の判定にはチーム全員の成績が必要なので、成績は全件取得してから自分の分を絞り込む
  // 全員分の成績（重い）は成績ページと同じキャッシュから取る
  const [{ data: player }, { battingStats: allBatting, pitchingStats: allPitching, games: allGames }, { data: settings }] = await Promise.all([
    supabase.from('players').select('*').eq('id', id).single(),
    fetchStatsDataset(supabase),
    supabase.from('settings').select('qualified_pa, qualified_ip').eq('id', 1).single(),
  ])

  if (!player) notFound()

  const allP = allPitching as Record<string, unknown>[]
  // 登板だけの試合も出場試合数に入れる
  const allB = withPitchingOnlyGames(allBatting as Record<string, unknown>[], allP)

  const getYear = (row: Record<string, unknown>) =>
    ((row.games as { date?: string })?.date ?? '').slice(0, 4)

  const bStats = allB.filter(s => s.player_id === id)
  const pStats = allP.filter(s => s.player_id === id)

  // 規定打席・規定投球回の閾値は「その年度の試合数 × 倍率」。通算は全試合数で計算する
  const qualifiedPaRate = settings?.qualified_pa ?? 3.1
  const qualifiedIpRate = settings?.qualified_ip ?? 1.0
  const gameCount = (year: string | null) =>
    year
      ? (allGames as { date: string }[]).filter(g => g.date?.startsWith(year)).length
      : allGames.length
  const paThreshold = (year: string | null) => gameCount(year) * qualifiedPaRate
  const outsThreshold = (year: string | null) => gameCount(year) * qualifiedIpRate * 3

  const bYears = [...new Set(bStats.map(getYear).filter(Boolean))].sort()
  const pYears = [...new Set(pStats.map(getYear).filter(Boolean))].sort()

  const battingYearRows = bYears.map(year => {
    const scope = allB.filter(s => getYear(s) === year)
    return {
      label: year,
      totals: computeBatting(bStats.filter(s => getYear(s) === year)),
      ranks: battingRanks(scope, id, paThreshold(year)),
    }
  })
  const battingTotal = bStats.length > 0
    ? { label: '通算', totals: computeBatting(bStats), ranks: battingRanks(allB, id, paThreshold(null)) }
    : null

  const pitchingYearRows = pYears.map(year => {
    const scope = allP.filter(s => getYear(s) === year)
    return {
      label: year,
      totals: computePitching(pStats.filter(s => getYear(s) === year)),
      ranks: pitchingRanks(scope, id, outsThreshold(year)),
    }
  })
  const pitchingTotal = pStats.length > 0
    ? { label: '通算', totals: computePitching(pStats), ranks: pitchingRanks(allP, id, outsThreshold(null)) }
    : null

  // sort は安定なので、残りが同じなら定義順（打撃→投手）になる
  const milestones = buildMilestones(battingTotal?.totals ?? null, pitchingTotal?.totals ?? null)
    .filter(m => m.remainingValue <= MILESTONE_NEAR)
    .sort((a, b) => a.remainingValue - b.remainingValue)
    .slice(0, MILESTONE_COUNT)

  // 直近の試合まで続いている連続試合記録（公式戦のみ。数え方は通算記録室と同じ）
  const officialPlayedGames = (allGames as { id: string; date: string; game_type: string; result: string | null }[])
    .filter(g => g.game_type === 'official' && g.result != null)
  const currentStreaks = buildCurrentStreaks(bStats, pStats, officialPlayedGames)

  // 獲得タイトル（公式戦の年度別1位。判定は通算記録室の歴代シーズン記録と同じ）
  const officialGamesInYear = (y: string) =>
    (allGames as { date: string; game_type: string }[]).filter(g => g.game_type === 'official' && g.date?.startsWith(y)).length
  const titles = buildPlayerTitles(allB, allP, id, officialGamesInYear, qualifiedPaRate, qualifiedIpRate)

  const profileRows = PROFILE_FIELDS.filter(f => f.key !== 'position' && f.key !== 'throws_bats' && player[f.key])

  return (
    <div className="space-y-8">
      <div>
        <Link href="/players" className="inline-flex items-center gap-1 text-sm font-medium text-gray-500 transition-colors hover:text-gray-900">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-4 w-4 shrink-0">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
          </svg>
          選手成績一覧
        </Link>
      </div>

      <div className={`grid gap-4${milestones.length > 0 ? ' md:grid-cols-2' : ''}`}>
        {/* 選手ヘッダー */}
        <div className="relative overflow-hidden rounded-3xl bg-band text-white shadow-xl shadow-blue-950/20">
          <div className="relative flex h-full items-center gap-5 p-6 sm:p-8">
            {player.photo_url ? (
              <Portrait src={player.photo_url} name={player.name} sizes="96px"
                className="h-20 w-20 sm:h-24 sm:w-24 rounded-2xl ring-2 ring-white/30" />
            ) : (
              <div className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20 text-3xl sm:text-4xl font-extrabold italic tabular-nums text-amber-300">
                {player.number ?? '-'}
              </div>
            )}
            <div>
              {player.photo_url && player.number != null && (
                <p className="text-lg font-extrabold italic tabular-nums leading-none text-amber-300">#{player.number}</p>
              )}
              <h1 className="mt-0.5 text-2xl sm:text-3xl font-extrabold">{player.name}</h1>
              {(player.position || player.throws_bats) && (
                <p className="mt-1 text-sm text-white/85">{[player.position, player.throws_bats].filter(Boolean).join('　')}</p>
              )}
              {player.notes && <p className="mt-1 text-sm text-white/85">{player.notes}</p>}
            </div>
          </div>
        </div>

        {/* もうすぐ達成（通算の積み上げ記録で、次の50刻みまで残り4以下のもの） */}
        {milestones.length > 0 && (
          <div className="relative overflow-hidden rounded-3xl bg-band text-white shadow-xl shadow-blue-950/20">
            <div className="relative p-6 sm:px-8">
              <p className="text-xs font-bold tracking-wide text-amber-300">もうすぐ達成</p>
              <ul className="mt-3 space-y-2.5">
                {milestones.map(m => (
                  <li key={m.key}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-bold">
                        {m.label}
                        <span className="ml-2 font-normal tabular-nums text-white/80">{m.current} / {m.target}</span>
                      </span>
                      <span className="shrink-0 text-white/80">
                        あと<span className="mx-0.5 text-lg font-extrabold tabular-nums text-amber-300">{m.remaining}</span>
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/20">
                      <div className="h-full rounded-full bg-amber-300" style={{ width: `${m.progress * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* 名鑑プロフィール（投打・守備位置はヘッダーに出しているので省く） */}
      {profileRows.length > 0 && (
        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-900/5">
          <h2 className="border-l-4 border-band pl-2.5 font-bold text-gray-900">プロフィール</h2>
          <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
            {profileRows.map(f => (
              <div key={f.key} className="contents">
                <dt className="text-xs font-bold text-gray-500 sm:pt-0.5">{f.label}</dt>
                <dd className="-mt-2 whitespace-pre-line text-sm text-gray-800 sm:mt-0">{player[f.key]}</dd>
              </div>
            ))}
          </dl>
          {player.profile_url && (
            <a href={player.profile_url} target="_blank" rel="noopener noreferrer"
              className="mt-4 inline-block text-sm font-medium text-blue-700 hover:underline">
              teams で選手紹介を見る ↗
            </a>
          )}
        </div>
      )}

      {/* 打撃成績 */}
      {battingTotal && (
        <div>
          <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold text-gray-900">
            <span className="inline-block h-5 w-1.5 rounded-full bg-band" />
            打撃成績
          </h2>
          <StatTable cols={BATTING_COLS} yearRows={battingYearRows} total={battingTotal} />
        </div>
      )}

      {/* 投手成績 */}
      {pitchingTotal && (
        <div>
          <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold text-gray-900">
            <span className="inline-block h-5 w-1.5 rounded-full bg-band" />
            投手成績
          </h2>
          <StatTable cols={PITCHING_COLS} yearRows={pitchingYearRows} total={pitchingTotal} />
        </div>
      )}

      {(battingTotal || pitchingTotal) && <RankLegend />}

      {/* 獲得タイトル */}
      {titles.length > 0 && (
        <div>
          <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold text-gray-900">
            <span className="inline-block h-5 w-1.5 rounded-full bg-band" />
            獲得タイトル
          </h2>
          <ul className="flex flex-wrap gap-2">
            {titles.map(t => (
              <li key={t.key} className="rounded-full bg-band px-3.5 py-1.5 text-sm font-medium text-white shadow">
                {t.label}
                <span className="tabular-nums text-white/80">({formatTitleYears(t.years)})</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-gray-500">
            公式戦のみ。各年度のチーム内1位（首位打者・最高出塁率は規定打席、最優秀防御率は規定投球回、最高勝率は{WIN_PCT_MIN_WINS}勝以上が対象。同率は全員）
          </p>
        </div>
      )}

      {/* 継続中の連続記録 */}
      {currentStreaks.length > 0 && (
        <div>
          <h2 className="mb-3 flex items-center gap-2.5 text-lg font-bold text-gray-900">
            <span className="inline-block h-5 w-1.5 rounded-full bg-band" />
            継続中の連続記録
          </h2>
          {/* 期間の開始位置を揃えるため、行をまたいだ3列グリッド（subgrid）にする */}
          <ul className="grid grid-cols-[auto_1fr_auto] divide-y divide-gray-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-900/5">
            {currentStreaks.map(s => (
              <li key={s.key} className="col-span-3 grid grid-cols-subgrid items-baseline gap-x-3 px-4 py-3">
                <span className="font-bold text-gray-700">連続{s.label}</span>
                <span className="text-sm tabular-nums text-gray-500">{s.from.replaceAll('-', '/')}〜</span>
                <span className="text-lg font-extrabold tabular-nums text-blue-950">{s.length}試合</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-gray-500">
            公式戦のみ。出場・登板はチームの試合で連続、それ以外は本人が出場した試合の中で連続（欠場した試合は途切れない）
          </p>
        </div>
      )}

      {!battingTotal && !pitchingTotal && (
        <div className="rounded-2xl bg-white py-16 text-center text-gray-400 shadow-sm ring-1 ring-gray-900/5">
          成績データがありません
        </div>
      )}
    </div>
  )
}
