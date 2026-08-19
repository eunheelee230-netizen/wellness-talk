import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "🌱 웰니스 톡",
  description: "중장년의 건강 고민을 들어주고 생활 해결책을 제안해주는 앱",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full">
      <body className="min-h-full">
        {/* 스마트폰 너비 한 벌 화면 — PC에서는 가운데 정렬 (PRD 4장) */}
        <div className="mx-auto min-h-screen w-full max-w-[420px] px-5 py-6">
          {children}
        </div>
      </body>
    </html>
  );
}
