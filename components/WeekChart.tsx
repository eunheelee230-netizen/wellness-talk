"use client";

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import type { DayStack, Habit } from "@/lib/habits";

// 최근 7일 달성률 막대그래프 (DESIGN ③ 중간 영역)
// 막대 하나를 습관별 색으로 나눠 쌓아서, 어느 날 어떤 습관을 했는지 한눈에 보인다
// 기록이 없는 날(값이 null)은 막대를 그리지 않아 자연스럽게 빈칸이 된다

// 습관별 색 (최대 3개) — 앱 테마(연두·브라운·크림) 안에서 서로 구분되는 색만 사용
// 빨강/주황 계열은 응급 안내 전용이라 쓰지 않는다 (DESIGN 공통 디자인 기준)
export const HABIT_COLORS = ["#8bc34a", "#a1887f", "#dce775"];

export default function WeekChart({
  stacks,
  habits,
}: {
  stacks: DayStack[];
  habits: Habit[];
}) {
  // recharts가 읽을 수 있게 { label, [습관id]: 값 } 형태로 펼친다
  const data = stacks.map((s) => ({ label: s.label, ...s.parts }));

  return (
    <>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={data} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          {/* 축 라벨도 공통 기준(최소 18px) — 라벨을 "13일"로 줄여 7개가 전부 표시되게 한다 */}
          <XAxis
            dataKey="label"
            interval={0}
            tick={{ fontSize: 18, fill: "#5d4037" }}
            tickLine={false}
            axisLine={{ stroke: "#5d4037" }}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 50, 100]}
            unit="%"
            width={56}
            tick={{ fontSize: 18, fill: "#5d4037" }}
            tickLine={false}
            axisLine={false}
          />
          {habits.map((h, i) => (
            <Bar
              key={h.id}
              dataKey={h.id}
              stackId="day"
              fill={HABIT_COLORS[i % HABIT_COLORS.length]}
              // 맨 아래 조각에만, 그날 달성률이 정확히 0일 때(기록은 있는데 아무것도 안 한 날)만 작은 받침을 준다
              // 기록 없는 날(rate가 null)은 받침도 없이 빈칸 — 0%와 빈칸이 구분된다
              // (recharts는 빈 값도 0으로 넘겨줘서, 우리 데이터의 rate로 직접 판단한다)
              minPointSize={
                i === 0
                  ? (_: unknown, idx: number) =>
                      stacks[idx]?.rate === 0 ? 3 : 0
                  : 0
              }
              radius={i === habits.length - 1 ? [6, 6, 0, 0] : [0, 0, 0, 0]}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>

      {/* 색 범례 — 어떤 색이 어떤 습관인지 (습관이 2개 이상일 때만 필요) */}
      {habits.length > 1 && (
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          {habits.map((h, i) => (
            <span key={h.id} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="inline-block h-4 w-4 rounded"
                style={{ background: HABIT_COLORS[i % HABIT_COLORS.length] }}
              />
              {h.name}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
