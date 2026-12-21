import { unstable_cache } from 'next/cache'
import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js'
import { fetchAllRows } from '@/lib/supabase/fetchAll'

// 成績ページで使う「全試合ぶんの成績」の取得をキャッシュする。
//
// batting_stats は数千行あり、毎回取り直すと 1000 行ずつのページングで往復が重なって遅い。
// そこで重いデータは Next.js のデータキャッシュに置き、毎回は軽い「指紋」だけを問い合わせる。
// 指紋（試合数・最終更新日時・成績の行数）が変われば別のキャッシュキーになるので、
// 管理画面で試合を登録・編集・削除すれば次の表示から自動で最新になる（明示的な破棄は不要）。
// 成績だけを直すときも編集画面は games を update するので、updated_at のトリガーで拾える
// （supabase/add_games_updated_at.sql）。

// キャッシュの中はリクエスト（cookie）に依存できないため、ログイン情報を持たない読み取り専用クライアントを使う。
// 閲覧は RLS で全員可なので、ログイン中かどうかで結果は変わらない
function createAnonClient(): SupabaseClient {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )
}

async function loadStatsDataset() {
  const supabase = createAnonClient()
  const [battingStats, pitchingStats, games] = await Promise.all([
    fetchAllRows((from, to) => supabase.from('batting_stats').select('*, games(date, game_type, tournament, opponent)').order('id').range(from, to)),
    fetchAllRows((from, to) => supabase.from('pitching_stats').select('*, games(date, game_type, tournament, opponent)').order('id').range(from, to)),
    fetchAllRows((from, to) => supabase.from('games').select('id, date, game_type, tournament, opponent, score_us, score_them, result').order('id').range(from, to)),
  ])
  return { battingStats, pitchingStats, games }
}

const loadStatsDatasetCached = unstable_cache(
  // 指紋は引数としてキャッシュキーに入る（関数の中では使わない）
  async (fingerprint: string) => {
    void fingerprint
    return loadStatsDataset()
  },
  ['stats-dataset-v1'],
  // 指紋で拾えない変更（登録の途中に表示された等）への保険として、1時間で作り直す
  { revalidate: 3600, tags: ['stats'] },
)

// 指紋を取る（行数は head:true で本体を返さない軽い問い合わせ）
async function fetchFingerprint(supabase: SupabaseClient): Promise<string | null> {
  const [games, batting, pitching] = await Promise.all([
    supabase.from('games').select('updated_at', { count: 'exact' }).order('updated_at', { ascending: false }).limit(1),
    supabase.from('batting_stats').select('id', { count: 'exact', head: true }),
    supabase.from('pitching_stats').select('id', { count: 'exact', head: true }),
  ])
  // updated_at 列が無い（SQL 未実行）などで指紋が取れないときはキャッシュしない
  if (games.error || batting.error || pitching.error) return null
  const latest = (games.data?.[0] as { updated_at?: string } | undefined)?.updated_at ?? ''
  return [games.count, latest, batting.count, pitching.count].join('|')
}

export async function fetchStatsDataset(supabase: SupabaseClient) {
  const fingerprint = await fetchFingerprint(supabase)
  return fingerprint ? loadStatsDatasetCached(fingerprint) : loadStatsDataset()
}
