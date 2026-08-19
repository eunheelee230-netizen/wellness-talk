"use client";

// 오늘의 체크에 쓰는 습관 카드 공통 부품 (DESIGN §4 components/ — 습관 카드)
//  · 목표 1회 습관: 탭 한 번에 체크 ✅ / 다시 탭하면 취소 (PRD 5장)
//  · 단계형 습관(물 8잔, 30분 걷기 등): 탭할 때마다 1단계씩 올라가고 ●○ 로 진행이 보인다
export default function HabitCard({
  name,
  steps,
  progress,
  done,
  onTap,
}: {
  name: string;
  steps: number;
  progress: number;
  done: boolean;
  onTap: () => void;
}) {
  const stepped = steps > 1;
  const hint = done
    ? "✅ 완료!"
    : stepped
      ? `${progress}/${steps} — 탭해서 하나 더!`
      : "탭해서 체크";

  return (
    <button
      type="button"
      onClick={onTap}
      className={`flex min-h-[64px] w-full flex-col justify-center gap-1 rounded-2xl px-4 py-3 text-lg font-bold ${
        done ? "bg-accent" : "border-2 border-accent bg-white"
      }`}
    >
      <span className="flex w-full items-center justify-between">
        <span>{name}</span>
        <span className="font-normal">{hint}</span>
      </span>
      {/* 단계형 진행 표시 — 채운 만큼 ●, 남은 만큼 ○ (완료되면 숨긴다) */}
      {stepped && !done && (
        <span aria-hidden className="tracking-widest text-accent">
          {"●".repeat(Math.min(progress, steps))}
          <span className="opacity-40">{"○".repeat(Math.max(steps - progress, 0))}</span>
        </span>
      )}
    </button>
  );
}
