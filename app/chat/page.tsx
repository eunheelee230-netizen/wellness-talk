import Link from "next/link";
import ChatScreen from "@/components/ChatScreen";

// 상담 화면 — 건강 고민 AI 채팅 (DESIGN ②)
export default function ChatPage() {
  return (
    <main className="flex flex-col gap-4">
      {/* 어느 화면에서든 홈으로 돌아가는 큰 버튼 (PRD 4장) */}
      <Link href="/" className="btn-big border-2 border-accent bg-white">
        🏠 홈으로
      </Link>

      <h1 className="text-center text-2xl font-bold">건강 고민 상담</h1>

      <ChatScreen />
    </main>
  );
}
