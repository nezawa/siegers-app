import type { NextConfig } from "next";

// 管理画面からアップロードした名鑑の写真（Supabase Storage）を next/image で表示するため
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
  experimental: {
    agentUpgrade: "security",
    // 一度表示したページをブラウザ側で30秒覚えておき、タブの行き来や戻る操作で待たせない。
    // 管理画面の保存後は router.refresh() で破棄されるので、自分の入力が古く見えることはない
    staleTimes: {
      dynamic: 30,
    },
  },
  // 旧「ブログ」の URL を News に転送する（共有済みのリンク対策）
  async redirects() {
    return [
      { source: "/blog", destination: "/news", permanent: true },
      { source: "/blog/:path*", destination: "/news/:path*", permanent: true },
      // 管理用の記事一覧は廃止（投稿・編集・削除は /news から行う）。
      // :path* は0階層にもマッチするので、完全一致のほうを先に書く
      { source: "/admin/blog", destination: "/news", permanent: false },
      { source: "/admin/news", destination: "/news", permanent: false },
      { source: "/admin/blog/:path*", destination: "/admin/news/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
