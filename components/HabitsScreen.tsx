"use client";

import { useEffect, useState } from "react";
import {
  type Habit,
  type HabitData,
  MAX_HABITS,
  RECOMMENDED,
  addHabit,
  ensureToday,
  last7Stacks,
  loadData,
  removeHabit,
  saveData,
  stepsOf,
  todayKey,
  toggleToday,
} from "@/lib/habits";
import WeekChart from "@/components/WeekChart";
import HabitCard from "@/components/HabitCard";

// 습관 화면 전체 — 오늘의 체크 + 최근 7일 그래프 + 습관 관리가 같은 데이터를 공유한다 (DESIGN ③)
// 습관이 하나도 없으면 추천 목록을 먼저 보여주고 등록을 유도한다 (DESIGN ③ 하단 규칙)
export default function HabitsScreen() {
  const [data, setData] = useState<HabitData | null>(null);
  const [input, setInput] = useState("");
  const [toDelete, setToDelete] = useState<Habit | null>(null);

  useEffect(() => {
    // localStorage는 브라우저에서만 읽을 수 있어서 화면이 뜬 뒤에 불러온다
    // (서버 렌더링과 첫 화면을 맞추기 위한 1회 로딩 — 의도된 패턴이라 경고를 끈다)
    const d = ensureToday(loadData());
    saveData(d);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData(d);
  }, []);

  if (!data) return null;

  // 변경 → 저장 → 화면 갱신을 한 곳에서 처리한다
  const apply = (change: (d: HabitData) => void) => {
    const next = structuredClone(data);
    change(next);
    saveData(next);
    setData(next);
  };

  const add = (name: string, steps: number = 1) => {
    apply((d) => {
      addHabit(d, name, steps);
    });
    setInput("");
  };

  const today = data.records[todayKey()] ?? { registered: [], checked: [] };
  const doneCount = today.checked.length;
  const isEmpty = data.habits.length === 0;
  const full = data.habits.length >= MAX_HABITS;
  const recommendable = RECOMMENDED.filter(
    (r) => !data.habits.some((h) => h.name === r.name)
  );

  // 격려 문구만 쓴다 — "실패" 류 표현 금지 (PRD 5장)
  const encourage =
    data.habits.length > 0 && doneCount === data.habits.length
      ? "오늘 목표를 모두 해냈어요! 정말 잘하셨어요 🌱"
      : doneCount > 0
        ? "잘하고 있어요! 남은 것도 가볍게 해봐요"
        : "탭 한 번이면 돼요. 하나부터 시작해 볼까요?";

  // ── 습관 관리 섹션 — 습관이 없으면 이 섹션이 맨 위로 온다 (DESIGN ③) ──
  const manageSection = (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold">습관 관리</h2>

      {isEmpty && (
        <p>실천할 건강 습관을 골라 시작해 보세요. (최대 {MAX_HABITS}개)</p>
      )}

      {!isEmpty && (
        <ul className="flex flex-col gap-3">
          {data.habits.map((h) => (
            <li
              key={h.id}
              className="flex min-h-[56px] items-center justify-between rounded-2xl border-2 border-accent bg-white px-4"
            >
              <span className="font-bold">{h.name}</span>
              {/* 삭제 버튼 — 빨강은 응급 안내 전용이라 브라운 계열로 쓴다 (DESIGN 공통 디자인 기준) */}
              <button
                type="button"
                onClick={() => setToDelete(h)}
                className="min-h-[56px] rounded-xl border-2 border-foreground/40 px-4"
              >
                삭제
              </button>
            </li>
          ))}
        </ul>
      )}

      {full ? (
        <p className="text-center">
          습관은 최대 {MAX_HABITS}개까지 등록할 수 있어요.
        </p>
      ) : (
        <>
          <p>추천 습관 — 탭 한 번으로 등록돼요</p>
          <div className="flex flex-wrap gap-2">
            {recommendable.map((r) => (
              <button
                key={r.name}
                type="button"
                onClick={() => add(r.name, r.steps)}
                className="min-h-[56px] rounded-full border-2 border-accent bg-white px-4"
              >
                + {r.name}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="직접 입력해도 돼요"
              className="min-h-[56px] w-0 flex-1 rounded-2xl border-2 border-accent bg-white px-4"
            />
            <button
              type="button"
              onClick={() => add(input)}
              className="btn-big bg-accent px-5 text-foreground"
            >
              등록
            </button>
          </div>
        </>
      )}
    </section>
  );

  return (
    <div className="flex flex-col gap-8">
      {/* 습관이 없으면: 추천 목록(습관 관리)을 먼저 보여주고 등록 유도 (DESIGN ③) */}
      {isEmpty ? (
        <>
          {manageSection}
          <p className="text-center">
            습관을 등록하면 오늘의 체크와 7일 그래프가 여기에 생겨요.
          </p>
        </>
      ) : (
        <>
          {/* ── 오늘의 체크 ── */}
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-bold">오늘의 체크</h2>
            <ul className="flex flex-col gap-3">
              {data.habits.map((h) => (
                <li key={h.id}>
                  <HabitCard
                    name={h.name}
                    steps={stepsOf(h)}
                    progress={today.progress?.[h.id] ?? 0}
                    done={today.checked.includes(h.id)}
                    onTap={() =>
                      apply((d) => {
                        toggleToday(d, h.id);
                      })
                    }
                  />
                </li>
              ))}
            </ul>
            <p className="text-center">{encourage}</p>
          </section>

          {/* ── 최근 7일 그래프 ── */}
          <section className="flex flex-col gap-3">
            <h2 className="text-xl font-bold">최근 7일</h2>
            {(() => {
              const stacks = last7Stacks(data);
              const todayRate = stacks[stacks.length - 1]?.rate;
              const hasAny = stacks.some((s) => s.rate !== null);
              if (!hasAny) {
                return <p>기록이 쌓이면 그래프가 여기에 그려져요.</p>;
              }
              return (
                <>
                  {todayRate !== null && (
                    <p className="text-center text-lg">
                      오늘 달성률 <span className="font-bold">{todayRate}%</span>
                    </p>
                  )}
                  <div className="flex flex-col gap-2 rounded-2xl border-2 border-accent bg-white p-3">
                    <WeekChart stacks={stacks} habits={data.habits} />
                  </div>
                  {/* 빠진 날이 있어도 격려만 한다 — "실패" 류 문구 금지 (PRD 5장, DESIGN ③) */}
                  <p className="text-center">
                    하루쯤 빠져도 괜찮아요. 다시 시작하면 돼요 🌱
                  </p>
                </>
              );
            })()}
          </section>

          {manageSection}
        </>
      )}

      {/* 삭제 확인 창 — PRD: "기록도 함께 지워져요" 안내 필수 */}
      {toDelete && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 px-5">
          <div className="w-full max-w-[380px] rounded-2xl bg-white p-6 text-center">
            <p className="text-xl font-bold">
              &lsquo;{toDelete.name}&rsquo; 습관을 삭제할까요?
            </p>
            <p className="mt-3">지금까지의 기록도 함께 지워져요.</p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setToDelete(null)}
                className="btn-big flex-1 border-2 border-accent bg-white"
              >
                취소
              </button>
              {/* 삭제 확정 버튼 — 빨강은 응급 전용이라 브라운으로 (DESIGN 공통 디자인 기준) */}
              <button
                type="button"
                onClick={() => {
                  apply((d) => {
                    removeHabit(d, toDelete.id);
                  });
                  setToDelete(null);
                }}
                className="btn-big flex-1 bg-foreground text-white"
              >
                삭제
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
