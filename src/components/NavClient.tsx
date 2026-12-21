'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const desktopLinkCls =
  'relative py-1 text-sm font-medium text-white/90 transition-colors hover:text-white ' +
  'after:absolute after:-bottom-0.5 after:left-0 after:h-0.5 after:w-0 after:rounded-full after:bg-white after:transition-all after:duration-300 hover:after:w-full'

// 管理メニューの項目（icon は 24x24 アウトラインアイコンのパス）
const ADMIN_MENU: { href: string; label: string; icon: string }[] = [
  {
    href: '/admin/games/new',
    label: '試合入力',
    icon: 'M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  {
    href: '/admin/players',
    label: '選手管理',
    icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z',
  },
  {
    href: '/admin/managers',
    label: 'マネージャー管理',
    icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  },
  {
    href: '/admin/opponents',
    label: '対戦相手管理',
    icon: 'M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2z',
  },
  {
    href: '/admin/tournaments',
    label: '大会管理',
    icon: 'M8 21h8m-4-4v4M7 4h10v5a5 5 0 01-10 0V4zM7 6H4a1 1 0 00-1 1v1a4 4 0 004 4M17 6h3a1 1 0 011 1v1a4 4 0 01-4 4',
  },
  {
    href: '/admin/settings',
    label: '設定',
    icon: 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4',
  },
]

const GEAR_ICON =
  'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z'

// スマホ下部タブバーの項目（右端の「管理」タブは別扱い）
const TABS: { href: string; label: string; icon: string }[] = [
  {
    href: '/',
    label: 'ホーム',
    icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
  },
  {
    href: '/about',
    label: '選手名鑑',
    icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
  },
  {
    href: '/games',
    label: '試合',
    icon: 'M21 12a9 9 0 11-18 0 9 9 0 0118 0zM6.2 5.6c2.3 2.6 2.3 10.2 0 12.8M17.8 5.6c-2.3 2.6-2.3 10.2 0 12.8',
  },
  {
    href: '/players',
    label: '成績',
    icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
  },
  {
    href: '/news',
    label: 'News',
    icon: 'M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z',
  },
]

const tabCls = (active: boolean) =>
  'relative flex h-16 flex-col items-center justify-center gap-1 transition-colors ' +
  (active ? 'text-white' : 'text-white/65 active:text-white')

function TabIcon({ d, active }: { d: string; active: boolean }) {
  return (
    <>
      {/* 選択中のタブは上端に金色のバー */}
      {active && <span className="absolute inset-x-3 top-0 h-[3px] rounded-b-full bg-amber-300" />}
      <svg
        className={`h-6 w-6 transition-transform ${active ? 'scale-110 text-amber-300' : ''}`}
        fill="none" stroke="currentColor" strokeWidth={active ? 2 : 1.8} viewBox="0 0 24 24"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d={d} />
      </svg>
    </>
  )
}

export default function NavClient({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [open, setOpen] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)
  const adminMenuRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const pathname = usePathname()

  // 管理シート表示中は背景のスクロールを止める
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  // 歯車メニューの外側をクリックしたら閉じる
  useEffect(() => {
    if (!adminOpen) return
    const handleClick = (e: MouseEvent) => {
      if (adminMenuRef.current && !adminMenuRef.current.contains(e.target as Node)) {
        setAdminOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [adminOpen])

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    setOpen(false)
    router.push('/')
    router.refresh()
  }

  const close = () => setOpen(false)

  return (
    <>
      {/* デスクトップナビ（ヘッダー中央） */}
      <div className="hidden sm:flex items-center gap-7 absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap">
        <Link href="/" className={desktopLinkCls}>Top</Link>
        <Link href="/about" className={desktopLinkCls}>選手名鑑</Link>
        <Link href="/games" className={desktopLinkCls}>試合結果</Link>
        <Link href="/players" className={desktopLinkCls}>成績</Link>
        <Link href="/news" className={desktopLinkCls}>News</Link>
      </div>

      {/* デスクトップ管理系（右端・縦中央） */}
      <div className="hidden sm:flex absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 items-center">
        {isLoggedIn ? (
          <div className="relative" ref={adminMenuRef}>
            <button
              onClick={() => setAdminOpen(o => !o)}
              aria-label="管理メニュー"
              className={`rounded-lg p-1.5 transition-colors hover:bg-white/15 hover:text-white ${adminOpen ? 'bg-white/15 text-white' : 'text-white/80'}`}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            {adminOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-52 overflow-hidden rounded-2xl bg-white shadow-xl shadow-blue-950/15 ring-1 ring-gray-900/10">
                <p className="border-b border-gray-100 bg-gray-50/80 px-4 py-2.5 text-[11px] font-semibold tracking-[0.2em] text-gray-400">
                  管理メニュー
                </p>
                <div className="py-1.5">
                  {ADMIN_MENU.map(item => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setAdminOpen(false)}
                      className="group flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-950"
                    >
                      <svg className="h-4 w-4 shrink-0 text-gray-400 transition-colors group-hover:text-band" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                      </svg>
                      {item.label}
                    </Link>
                  ))}
                </div>
                <button
                  onClick={() => { setAdminOpen(false); handleLogout() }}
                  className="group flex w-full items-center gap-3 border-t border-gray-100 px-4 py-2.5 text-left text-sm font-medium text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600"
                >
                  <svg className="h-4 w-4 shrink-0 text-gray-400 transition-colors group-hover:text-red-500" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  ログアウト
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            href="/admin/login"
            aria-label="管理者ログイン"
            className="rounded-lg p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </Link>
        )}
      </div>

      {/* モバイル下部タブバー */}
      <nav
        aria-label="メインメニュー"
        className="sm:hidden fixed inset-x-0 bottom-0 z-50 bg-band shadow-[0_-4px_16px_rgba(23,37,84,0.18)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
        <div className="grid grid-cols-6">
          {TABS.map(tab => {
            // 管理メニューを開いている間は、管理タブだけを選択中に見せる
            const active = !open && (tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href))
            return (
              <Link
                key={tab.href}
                href={tab.href}
                onClick={close}
                aria-current={active ? 'page' : undefined}
                className={tabCls(active)}
              >
                <TabIcon d={tab.icon} active={active} />
                <span className="text-[10px] font-medium leading-none tracking-wide">{tab.label}</span>
              </Link>
            )
          })}
          {isLoggedIn ? (
            <button
              onClick={() => setOpen(o => !o)}
              aria-label="管理メニュー"
              aria-expanded={open}
              className={tabCls(open || pathname.startsWith('/admin'))}
            >
              <TabIcon d={GEAR_ICON} active={open || pathname.startsWith('/admin')} />
              <span className="text-[10px] font-medium leading-none tracking-wide">管理</span>
            </button>
          ) : (
            <Link
              href="/admin/login"
              onClick={close}
              aria-current={pathname.startsWith('/admin') ? 'page' : undefined}
              className={tabCls(pathname.startsWith('/admin'))}
            >
              <TabIcon d={GEAR_ICON} active={pathname.startsWith('/admin')} />
              <span className="text-[10px] font-medium leading-none tracking-wide">管理</span>
            </Link>
          )}
        </div>
      </nav>

      {/* モバイル管理メニュー（画面中央のダイアログ。背景タップで閉じる） */}
      {open && isLoggedIn && (
        <div className="sm:hidden fixed inset-0 z-40 flex items-center justify-center px-6 pb-[calc(4rem+env(safe-area-inset-bottom))]">
          <div className="absolute inset-0 bg-blue-950/40" onClick={close} />
          <div role="dialog" aria-label="管理メニュー" className="relative w-full max-w-xs overflow-hidden rounded-2xl bg-white shadow-xl shadow-blue-950/25 ring-1 ring-gray-900/10">
            <p className="border-b border-gray-100 bg-gray-50/80 px-4 py-2.5 text-[11px] font-semibold tracking-[0.2em] text-gray-400">
              管理メニュー
            </p>
            <div className="py-1.5">
              {ADMIN_MENU.map(item => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={close}
                  className="group flex items-center gap-3 px-4 py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-950"
                >
                  <svg className="h-5 w-5 shrink-0 text-gray-400 transition-colors group-hover:text-band" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                  </svg>
                  {item.label}
                </Link>
              ))}
            </div>
            <button
              onClick={handleLogout}
              className="group flex w-full items-center gap-3 border-t border-gray-100 px-4 py-3 text-left text-sm font-medium text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <svg className="h-5 w-5 shrink-0 text-gray-400 transition-colors group-hover:text-red-500" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              ログアウト
            </button>
          </div>
        </div>
      )}
    </>
  )
}
