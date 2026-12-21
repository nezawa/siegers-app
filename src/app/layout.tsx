import type { Metadata, Viewport } from 'next'
import { GeistSans } from 'geist/font/sans'
import { Noto_Sans_JP } from 'next/font/google'
import { Suspense } from 'react'
import './globals.css'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import FooterSlot from '@/components/FooterSlot'
import NavigationSpinner from '@/components/NavigationSpinner'
import TapFeedback from '@/components/TapFeedback'

const notoSansJP = Noto_Sans_JP({
  subsets: ['latin'],
  variable: '--font-noto-sans-jp',
})

export const metadata: Metadata = {
  // 各ページで title を定義すると「小雀シーガーズ | 〇〇」になる（default はトップページ用）
  title: {
    default: '小雀シーガーズ',
    template: '小雀シーガーズ | %s',
  },
  description: '草野球チーム 小雀シーガーズの公式サイト',
  // iOS でホーム画面に追加したときの表示名・ステータスバー
  appleWebApp: {
    capable: true,
    title: '小雀シーガーズ',
    statusBarStyle: 'default',
  },
}

export const viewport: Viewport = {
  themeColor: '#6c9dc6', // --color-band（Android のアドレスバー色）
  viewportFit: 'cover', // iPhone のホームバー領域（safe-area）を下部タブバーで扱うため
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ja" className={`${GeistSans.variable} ${notoSansJP.variable} h-full`}>
      <body className="min-h-full flex flex-col overflow-x-clip bg-slate-100 pb-[calc(4rem+env(safe-area-inset-bottom))] sm:pb-0 text-gray-900 antialiased">
        <Navbar />
        <div className="flex flex-1 flex-col">
          {children}
        </div>
        <FooterSlot>
          <Footer />
        </FooterSlot>
        {/* useSearchParams を使うコンポーネントは Suspense で囲む決まり */}
        <Suspense fallback={null}>
          <NavigationSpinner />
        </Suspense>
        <TapFeedback />
      </body>
    </html>
  )
}
