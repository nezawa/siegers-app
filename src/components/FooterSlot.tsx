'use client'

import { usePathname } from 'next/navigation'

// スマホではフッターをホームだけに出す（他ページは下部タブバーで完結させる）。PC は全ページに出す
export default function FooterSlot({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return <div className={pathname === '/' ? '' : 'hidden sm:block'}>{children}</div>
}
