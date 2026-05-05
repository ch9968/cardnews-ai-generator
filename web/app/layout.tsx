import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CardNews AI",
  description: "AI가 매일 만드는 브랜드 맞춤 카드뉴스",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">{children}</body>
    </html>
  );
}
