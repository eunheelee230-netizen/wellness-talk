import Link from "next/link";
import HabitsScreen from "@/components/HabitsScreen";

// 습관 화면 — 한 화면에 오늘 체크(작업 4)·7일 그래프(작업 5)·습관 관리(작업 3)를 담는다 (DESIGN ③)
export default function HabitsPage() {
  return (
    <main className="flex flex-col gap-6">
      {/* 어느 화면에서든 홈으로 돌아가는 큰 버튼 (PRD 4장) */}
      <Link href="/" className="btn-big border-2 border-accent bg-white">
        🏠 홈으로
      </Link>

      <h1 className="text-center text-2xl font-bold">오늘 습관 체크</h1>

      <HabitsScreen />
    </main>
  );
}
