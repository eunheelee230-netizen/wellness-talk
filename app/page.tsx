import Link from "next/link";
import FirstVisitNotice from "@/components/FirstVisitNotice";

// 홈 화면 — 큰 버튼 2개로 두 기능에 진입한다 (DESIGN ①)
export default function Home() {
  return (
    <main className="flex min-h-[90vh] flex-col">
      <h1 className="pt-4 text-center text-3xl font-bold">🌱 웰니스 톡</h1>

      <div className="flex flex-1 flex-col justify-center gap-5">
        <Link href="/chat" className="btn-big bg-accent text-foreground">
          💬 건강 고민 상담하기
        </Link>
        <Link
          href="/habits"
          className="btn-big border-2 border-accent bg-white"
        >
          ✅ 오늘 습관 체크하기
        </Link>
      </div>

      <p className="pb-2 text-center">
        이 앱은 의학적 진단을 대신하지 않습니다
      </p>

      <FirstVisitNotice />
    </main>
  );
}
