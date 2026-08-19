import { todayKey } from "@/lib/habits";

// 하루 10회 상담 제한 — 브라우저 기준 카운트 (PRD 5장)
// 우회 가능성은 감수한다 — 최종 안전장치는 서버의 500회 상한과 OpenAI 월 $5 한도

const STORAGE_KEY = "wellness-chat-count";
export const DAILY_LIMIT = 10;

type DayCount = { date: string; count: number };

export function getTodayCount(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const c = JSON.parse(raw) as DayCount;
      // 날짜가 바뀌면 자동으로 0부터 다시 센다
      // count가 숫자가 아니면(저장값 훼손) 0으로 취급 — 문자열이면 "10"+1="101"처럼 꼬인다
      if (
        c &&
        c.date === todayKey() &&
        typeof c.count === "number" &&
        Number.isFinite(c.count)
      ) {
        return c.count;
      }
    }
  } catch {
    // 데이터가 깨졌으면 0으로 취급
  }
  return 0;
}

export function isDailyLimitReached(): boolean {
  return getTodayCount() >= DAILY_LIMIT;
}

// 답변을 성공적으로 받았을 때만 1회로 센다 (오류난 시도는 세지 않아 억울함 방지)
export function countOneChat(): void {
  const next: DayCount = { date: todayKey(), count: getTodayCount() + 1 };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
}
