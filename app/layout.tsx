import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '여의도 조대리 — 밥약·고객 관리',
  description: '여의도는 밥약으로 돌아간다. 점심·저녁 밥약과 고객을 한 판에서 관리하세요.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link
          rel="preconnect"
          href="https://cdn.jsdelivr.net"
          crossOrigin="anonymous"
        />
        <link
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.css"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
