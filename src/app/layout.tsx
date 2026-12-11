import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import './globals.css';
import { SiteHeader } from '@/components/layout/site-header';
import { SiteFooter } from '@/components/layout/site-footer';
import { SideLabel, Ticker } from '@/components/layout/ticker';
import { SITE_DESCRIPTION, SITE_NAME, SITE_OG_IMAGE, SITE_URL } from '@/lib/site';
import { GATE_COOKIE, isUnlocked } from '@/lib/gate/rules';

export const metadata: Metadata = {
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  icons: { icon: '/favicon.svg' },
  metadataBase: new URL(SITE_URL),
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'ko_KR', title: SITE_NAME, description: SITE_DESCRIPTION, images: [SITE_OG_IMAGE] },
  twitter: { card: 'summary_large_image', title: SITE_NAME, description: SITE_DESCRIPTION, images: [SITE_OG_IMAGE] },
};

// modal: About Us 처럼 지금 화면 위에 띄우는 팝업 자리 (app/@modal)
export default async function RootLayout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  // 입장 전에는 헤더 메뉴·티커(서비스 이름, 현황)도 보이지 않게 한다
  const inside = isUnlocked((await cookies()).get(GATE_COOKIE)?.value);
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Playfair+Display:ital,wght@0,700;1,700&family=Hahmlet:wght@700;800&display=swap"
        />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css" />
      </head>
      <body>
        {inside && <SiteHeader />}
        {children}
        {inside && (
          <>
            <SiteFooter />
            {modal}
            <SideLabel />
            <Ticker />
          </>
        )}
      </body>
    </html>
  );
}
