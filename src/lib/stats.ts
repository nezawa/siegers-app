// 野球成績の計算・表示ヘルパー。
// 通算成績（/players）と個人成績（/players/[id]）で同じ式を使うための単一の置き場。
// 率系は分母0のとき「-」を返す（NaN/Infinity を画面に出さない）。
//
// 記録の流儀（入力時のチェックは lib/validateStats.ts）:
//   - hits は二塁打・三塁打・本塁打を含む総安打数（単打 = hits - doubles - triples - hr）
//   - risp_ab / risp_hits は「打数」ベース（四球・死球・犠打・犠飛は含まない）
//   - 敵失（reach_on_error）での出塁は ab に含む

export function fmt(numerator: number, denominator: number, digits = 3): string {
  if (denominator === 0) return '-'
  return (numerator / denominator).toFixed(digits).replace(/^0/, '')
}

export function fmtOps(obp: number | null, slg: number | null): string {
  if (obp === null || slg === null) return '-'
  return (obp + slg).toFixed(3)
}

// 投球回は「5.1 = 5回1/3」の野球表記。小数部をそのままアウト数(0〜2)として扱う
export function ipToOuts(ip: number): number {
  const innings = Math.floor(ip)
  const outs = Math.round((ip - innings) * 10)
  return innings * 3 + outs
}

export function sumIp(ips: number[]): { display: string; outs: number } {
  const totalOuts = ips.reduce((sum, ip) => sum + ipToOuts(ip), 0)
  const innings = Math.floor(totalOuts / 3)
  const rem = totalOuts % 3
  return { display: rem === 0 ? `${innings}` : `${innings}.${rem}`, outs: totalOuts }
}

export function outsToIp(outs: number): string {
  const inn = Math.floor(outs / 3)
  const rem = outs % 3
  return rem === 0 ? `${inn}` : `${inn}.${rem}`
}

// 防御率の換算イニング数。1試合7回制の草野球に合わせて「1イニングあたりの自責点 × 7」で計算する
// （プロ野球など9回制なら 9。ここを変えれば通算・個人・チーム年度別・ランキングの全てに効く）
export const ERA_INNINGS = 7

// 防御率の生値。投球回0のときは null（0除算を画面に出さない）
export function eraValue(er: number, totalOuts: number): number | null {
  if (totalOuts === 0) return null
  return (er * ERA_INNINGS * 3) / totalOuts
}

export function fmtEra(er: number, totalOuts: number): string {
  const value = eraValue(er, totalOuts)
  return value === null ? '-' : value.toFixed(2)
}

// 7イニングあたりの回数（奪三振率・与四球率）。防御率と同じ換算イニング数を使う。投球回0のときは null
export function perInningsValue(count: number, totalOuts: number): number | null {
  if (totalOuts === 0) return null
  return (count * ERA_INNINGS * 3) / totalOuts
}

// WHIP =（被安打 + 与四球）÷ 投球回。投球回0のときは null
export function whipValue(hitsAllowed: number, bb: number, totalOuts: number): number | null {
  if (totalOuts === 0) return null
  return ((hitsAllowed + bb) * 3) / totalOuts
}

const fmt2 = (value: number | null): string => (value === null ? '-' : value.toFixed(2))

// Supabase から返る成績行。集計に使うキーだけ数値として拾う
type StatRow = Record<string, unknown>

const num = (row: StatRow, key: string): number => (row[key] as number) ?? 0

const sum = (rows: StatRow[], key: string): number =>
  rows.reduce((s, row) => s + num(row, key), 0)

const count = (rows: StatRow[], key: string): number =>
  rows.filter(row => Boolean(row[key])).length

// 出場試合数は打撃成績の行数で数えるため、登板だけで打撃成績の行が無い試合を
// 全項目0の打撃行として補う（打席の無い投手も「試合数」「出席率」に出場として入る）。
// 集計用の行にだけ足し、DB には保存しない
export function withPitchingOnlyGames<T extends StatRow>(batting: T[], pitching: StatRow[]): T[] {
  const key = (row: StatRow) => `${row.player_id}|${row.game_id}`
  const batted = new Set(batting.map(key))
  const added = new Set<string>()
  const filler: T[] = []
  for (const row of pitching) {
    const k = key(row)
    if (batted.has(k) || added.has(k)) continue
    added.add(k)
    filler.push({ player_id: row.player_id, game_id: row.game_id, games: row.games } as unknown as T)
  }
  return [...batting, ...filler]
}

export type BattingTotals = ReturnType<typeof computeBatting>

export function computeBatting(rows: StatRow[]) {
  const games = rows.length
  const pa = sum(rows, 'pa')
  const ab = sum(rows, 'ab')
  const hits = sum(rows, 'hits')
  const doubles = sum(rows, 'doubles')
  const triples = sum(rows, 'triples')
  const hr = sum(rows, 'hr')
  const rbi = sum(rows, 'rbi')
  const runs = sum(rows, 'runs')
  const sb = sum(rows, 'sb')
  const bb = sum(rows, 'bb')
  const hbp = sum(rows, 'hbp')
  const sac_fly = sum(rows, 'sac_fly')
  const sac_bunt = sum(rows, 'sac_bunt')
  const k = sum(rows, 'k')
  const gidp = sum(rows, 'gidp')
  const reach_on_error = sum(rows, 'reach_on_error')
  const errors = sum(rows, 'errors')
  const cs = sum(rows, 'cs')
  const risp_ab = sum(rows, 'risp_ab')
  const risp_hits = sum(rows, 'risp_hits')
  // 塁打数 = 単打 + 2×二塁打 + 3×三塁打 + 4×本塁打。hits が長打を含む前提なのでこの形に畳める
  const tb = hits + doubles + 2 * triples + 3 * hr
  const obpDenom = ab + bb + hbp + sac_fly
  const obpNum = hits + bb + hbp
  const obp = obpDenom > 0 ? obpNum / obpDenom : null
  const slg = ab > 0 ? tb / ab : null
  return {
    games, pa, ab, hits, doubles, triples, hr, rbi, runs, sb,
    bb, hbp, sac_fly, sac_bunt, k, gidp, reach_on_error, errors, cs,
    risp_ab, risp_hits, tb,
    avg: fmt(hits, ab),
    obp: obpDenom > 0 ? fmt(obpNum, obpDenom) : '-',
    slg: ab > 0 ? fmt(tb, ab) : '-',
    ops: fmtOps(obp, slg),
    // ISO（長打率 - 打率）= (塁打数 - 安打) / 打数。差を取ってから丸めると表示の長打率・打率と食い違うことがあるので、分子から直接出す
    iso: fmt(tb - hits, ab),
    // 三振率 = 三振 / 打席（四球・死球・犠打・犠飛も分母に含める）
    k_rate: fmt(k, pa),
    risp_avg: fmt(risp_hits, risp_ab),
    // 比較用の数値（順位判定に使う）。表示用の文字列と式がずれないよう同じ値から作る
    avgValue: ab > 0 ? hits / ab : null,
    obpValue: obp,
    slgValue: slg,
    opsValue: obp !== null && slg !== null ? obp + slg : null,
    isoValue: ab > 0 ? (tb - hits) / ab : null,
    kRateValue: pa > 0 ? k / pa : null,
    rispAvgValue: risp_ab > 0 ? risp_hits / risp_ab : null,
  }
}

export type PitchingTotals = ReturnType<typeof computePitching>

export function computePitching(rows: StatRow[]) {
  const appearances = rows.length
  const wins = count(rows, 'is_win')
  const holds = count(rows, 'is_hold')
  const saves = count(rows, 'is_save')
  const losses = count(rows, 'is_loss')
  const { display: ip, outs: totalOuts } = sumIp(rows.map(row => (row.ip as number) ?? 0))
  const er = sum(rows, 'er')
  const hits_allowed = sum(rows, 'hits_allowed')
  const k = sum(rows, 'k')
  const bb = sum(rows, 'bb')
  const wl = wins + losses
  const kRate = perInningsValue(k, totalOuts)
  const bbRate = perInningsValue(bb, totalOuts)
  // K-BB = 奪三振 ÷ 与四球。与四球0のときは null
  const kbb = bb > 0 ? k / bb : null
  const whip = whipValue(hits_allowed, bb, totalOuts)
  return {
    appearances, wins, holds, saves, losses, totalOuts,
    winPct: wl > 0 ? (wins / wl).toFixed(3).replace(/^0/, '') : '-',
    era: fmtEra(er, totalOuts),
    ip,
    pitch_count: sum(rows, 'pitch_count'),
    runs: sum(rows, 'runs'),
    er,
    cg: count(rows, 'is_cg'),
    sho: count(rows, 'is_sho'),
    hits_allowed,
    hr_allowed: sum(rows, 'hr_allowed'),
    k,
    bb,
    hbp: sum(rows, 'hbp'),
    balk: sum(rows, 'balk'),
    wp: sum(rows, 'wp'),
    kRate: fmt2(kRate),
    bbRate: fmt2(bbRate),
    kbb: fmt2(kbb),
    whip: fmt2(whip),
    // 比較用の数値（順位判定に使う）。表示用の文字列と式がずれないよう同じ関数から作る
    eraValue: eraValue(er, totalOuts),
    winPctValue: wl > 0 ? wins / wl : null,
    kRateValue: kRate,
    bbRateValue: bbRate,
    kbbValue: kbb,
    whipValue: whip,
  }
}
