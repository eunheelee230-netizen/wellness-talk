import type { ReactNode } from "react";

// 대화 말풍선 공통 부품 (DESIGN §4 components/ — 말풍선)
// 색 규칙: 내 질문 연두 / AI 답변 연두 테두리 / 오류 안내 브라운 테두리(중립)
//          빨강·주황(danger)은 응급 안내 전용 (DESIGN 공통 디자인 기준)
export default function Bubble({
  role,
  emergency,
  error,
  children,
}: {
  role: "user" | "assistant";
  emergency?: boolean;
  error?: boolean;
  children: ReactNode;
}) {
  const look =
    role === "user"
      ? "self-end bg-accent"
      : emergency
        ? "self-start border-[3px] border-danger bg-danger/10"
        : error
          ? "self-start border-2 border-foreground/40 bg-white"
          : "self-start border-2 border-accent bg-white";
  return (
    <div
      className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 ${look}`}
    >
      {children}
    </div>
  );
}
