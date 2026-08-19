// AI 답변 텍스트를 읽기 쉽게 꾸미는 공통 부품 (DESIGN §4 components/)
//  · 아이콘 제목 줄(🔍 왜 그럴까요? / 💡 이렇게 해 보세요 / 🏥 병원에 가면 좋은 경우)은 굵게
//  · ①②③ 항목은 번호를 굵게 하고 살짝 들여쓰기
//  · 마크다운 해석 없이 React 텍스트 렌더링만 사용 — XSS 안전 유지
const HEADER_ICONS = ["🔍", "💡", "🏥"];
const ITEM_MARK = /^([①②③])\s?(.*)$/;

export default function ReplyText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <span className="flex flex-col gap-0.5">
      {lines.map((line, i) => {
        const t = line.trim();
        if (t === "") {
          // 빈 줄 = 문단 사이 간격
          return <span key={i} className="h-2" aria-hidden />;
        }
        if (HEADER_ICONS.some((icon) => t.startsWith(icon))) {
          return (
            <span key={i} className="mt-1 font-bold">
              {t}
            </span>
          );
        }
        const m = t.match(ITEM_MARK);
        if (m) {
          return (
            <span key={i} className="pl-1">
              <span className="font-bold">{m[1]}</span> {m[2]}
            </span>
          );
        }
        return <span key={i}>{line}</span>;
      })}
    </span>
  );
}
