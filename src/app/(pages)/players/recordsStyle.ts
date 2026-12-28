// 通算記録室の表で共通の見た目（サーバー側の RecordsRoom とクライアント側の AchievedTable の両方で使う）
export const thCls = 'whitespace-nowrap px-3 py-2.5 text-center text-xs font-semibold text-white'
export const tdCls = 'whitespace-nowrap px-3 py-2.5 text-center text-sm tabular-nums'

export const fmtDate = (d: string) => d.replaceAll('-', '/')
