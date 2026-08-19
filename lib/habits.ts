// 습관 데이터의 localStorage 저장·읽기 도우미 — DESIGN.md "습관 체크 데이터 흐름"
// 저장 형태: 습관 목록(고유 id) + 날짜별 { registered(그날 등록돼 있던 습관), checked(체크한 습관) }
// → 나중에 습관을 추가해도 과거 날짜의 달성률이 바뀌지 않는다

// steps: 하루 목표 횟수 (예: 물 8잔 = 8단계, 30분 걷기 = 10분씩 3단계). 없으면 1(탭 한 번 완료)
export type Habit = { id: string; name: string; steps?: number };
// progress: 단계형 습관의 오늘 진행 횟수 (habit id → 탭 수). checked가 완료 여부의 기준인 건 그대로
export type DayRecord = {
  registered: string[];
  checked: string[];
  progress?: Record<string, number>;
};
export type HabitData = {
  habits: Habit[];
  records: Record<string, DayRecord>;
};

const STORAGE_KEY = "wellness-habits";
export const MAX_HABITS = 3;

// 처음 등록할 때 보여주는 추천 습관 목록 (PRD 5장)
// steps가 있는 항목은 탭할 때마다 1단계씩 오른다 (물 한 잔 = 1탭, 걷기 10분 = 1탭)
export const RECOMMENDED: { name: string; steps: number }[] = [
  { name: "물 8잔 마시기", steps: 8 },
  { name: "30분 걷기", steps: 3 },
  { name: "11시 전에 자기", steps: 1 },
  { name: "아침 스트레칭", steps: 1 },
  { name: "계단 이용하기", steps: 1 },
  { name: "저녁 산책", steps: 1 },
];

// 습관의 목표 횟수 — steps가 없거나 이상하면 1로 취급 (기존 저장 데이터 호환)
export function stepsOf(habit: Habit | undefined): number {
  return habit && typeof habit.steps === "number" && habit.steps >= 1
    ? Math.floor(habit.steps)
    : 1;
}

// 날짜를 "YYYY-MM-DD" 키로 바꾼다 — 사용자 기기의 현지 시각 기준 (DESIGN)
function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// "하루"는 자정(00시) 기준
export function todayKey(): string {
  return dateKey(new Date());
}

// 최근 7일, 습관별 달성 기여도 — 막대 하나를 습관별 색으로 나눠 쌓기 위한 데이터 (DESIGN ③)
//  · parts[습관 id] = 그 습관이 그날 채운 %포인트 (완료 = 100/등록 수, 단계형은 진행도만큼)
//    → 습관들의 parts를 다 더하면 그날의 달성률이 된다
//  · 기록이 없는 날(습관 등록 이전)은 null로 두어 그래프에서 빈칸이 된다
export type DayStack = {
  key: string;
  label: string;
  parts: Record<string, number | null>;
  rate: number | null;
};

export function last7Stacks(data: HabitData): DayStack[] {
  const out: DayStack[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dateKey(d);
    const rec = data.records[key];
    const parts: Record<string, number | null> = {};
    let rate: number | null = null;
    if (rec && rec.registered.length > 0) {
      let sum = 0;
      for (const h of data.habits) {
        if (!rec.registered.includes(h.id)) {
          parts[h.id] = 0; // 그날 아직 등록 전이던 습관 — 기여 없음
          continue;
        }
        const steps = stepsOf(h);
        const done = rec.checked.includes(h.id)
          ? steps
          : Math.min(rec.progress?.[h.id] ?? 0, steps);
        const part = (done / steps / rec.registered.length) * 100;
        parts[h.id] = Math.round(part * 10) / 10;
        sum += part;
      }
      rate = Math.round(sum);
    } else {
      // 기록 자체가 없는 날 — 모든 습관을 null로 두면 그래프에 막대가 그려지지 않는다
      for (const h of data.habits) parts[h.id] = null;
    }
    // 라벨은 달력처럼 날짜 숫자만 — 18px 글자로도 폰 화면에 7개가 여유 있게 (DESIGN 공통 기준)
    out.push({ key, label: String(d.getDate()), parts, rate });
  }
  return out;
}

// 문자열 배열인지 확인 (저장 데이터 검증용)
function isStringArray(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === "string");
}

// 저장된 데이터가 정확한 형태인지 필드 단위로 검증한다
// — 형태가 어긋난 값이 남아 있으면 화면이 통째로 깨질 수 있어서 (보안 점검 8순위)
function isValidData(v: unknown): v is HabitData {
  if (!v || typeof v !== "object") return false;
  const d = v as HabitData;
  if (
    !Array.isArray(d.habits) ||
    !d.habits.every(
      (h) =>
        h &&
        typeof h.id === "string" &&
        typeof h.name === "string" &&
        (h.steps === undefined || typeof h.steps === "number")
    )
  ) {
    return false;
  }
  if (!d.records || typeof d.records !== "object") return false;
  return Object.values(d.records).every(
    (r) =>
      r &&
      isStringArray(r.registered) &&
      isStringArray(r.checked) &&
      (r.progress === undefined ||
        (typeof r.progress === "object" &&
          r.progress !== null &&
          Object.values(r.progress).every((n) => typeof n === "number")))
  );
}

export function loadData(): HabitData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidData(parsed)) {
        return parsed;
      }
    }
  } catch {
    // 저장된 데이터가 깨졌으면 빈 상태로 새로 시작한다
  }
  return { habits: [], records: {} };
}

export function saveData(data: HabitData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// 오늘 기록이 없으면 현재 습관 목록을 분모(registered)로 삼아 만들어 둔다
// 앱을 열지 않고 지나간 날도 등록 이후라면 0%로 보여야 하므로(DESIGN ③),
// 최근 7일 중 첫 기록일 이후의 빈 날짜를 현재 습관 목록으로 채워 둔다
// (앱이 닫혀 있는 동안에는 습관 목록이 바뀔 수 없어 현재 목록이 곧 그날의 목록이다)
export function ensureToday(data: HabitData): HabitData {
  const recordKeys = Object.keys(data.records);
  const firstKey = recordKeys.length > 0 ? recordKeys.sort()[0] : todayKey();
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dateKey(d);
    if (key >= firstKey && !data.records[key]) {
      data.records[key] = {
        registered: data.habits.map((h) => h.id),
        checked: [],
      };
    }
  }
  return data;
}

// 습관 추가 — 최대 3개, 오늘의 분모에는 넣되 과거 날짜는 건드리지 않는다
// steps: 하루 목표 횟수 (추천 목록에서 오거나, 직접 입력은 1)
export function addHabit(
  data: HabitData,
  name: string,
  steps: number = 1
): HabitData {
  const trimmed = name.trim();
  if (!trimmed || data.habits.length >= MAX_HABITS) return data;
  const habit: Habit = {
    id: `h-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: trimmed,
    steps: steps >= 1 ? Math.floor(steps) : 1,
  };
  data.habits.push(habit);
  ensureToday(data);
  // ensureToday가 방금 오늘 기록을 만들었다면 이미 새 습관이 들어 있다 — 중복으로 세지 않게 확인 후 추가
  const todayRec = data.records[todayKey()];
  if (!todayRec.registered.includes(habit.id)) {
    todayRec.registered.push(habit.id);
  }
  return data;
}

// 오늘 카드 탭 (당일만 가능, PRD 5장)
//  · 목표 1회 습관: 탭 한 번에 완료 ↔ 다시 탭하면 취소 (기존 동작 그대로)
//  · 단계형 습관(물 8잔 등): 탭할 때마다 1단계씩 오르고, 목표를 채우면 완료.
//    완료 상태에서 다시 탭하면 0부터 다시 시작한다 (당일 취소 규칙 유지)
export function toggleToday(data: HabitData, id: string): HabitData {
  ensureToday(data);
  const rec = data.records[todayKey()];
  if (!rec.registered.includes(id)) return data;

  const steps = stepsOf(data.habits.find((h) => h.id === id));

  if (rec.checked.includes(id)) {
    // 완료 상태에서 탭 → 취소 (단계형이면 진행도도 0으로)
    rec.checked = rec.checked.filter((x) => x !== id);
    if (rec.progress) delete rec.progress[id];
    return data;
  }

  if (steps <= 1) {
    rec.checked.push(id);
    return data;
  }

  // 단계형: 1단계 올리고, 목표에 닿으면 완료 처리
  if (!rec.progress) rec.progress = {};
  const next = (rec.progress[id] ?? 0) + 1;
  rec.progress[id] = next;
  if (next >= steps) {
    rec.checked.push(id);
  }
  return data;
}

// 습관 삭제 — PRD 규칙대로 과거 기록에서도 함께 지운다 ("기록도 함께 지워져요")
export function removeHabit(data: HabitData, id: string): HabitData {
  data.habits = data.habits.filter((h) => h.id !== id);
  for (const rec of Object.values(data.records)) {
    rec.registered = rec.registered.filter((x) => x !== id);
    rec.checked = rec.checked.filter((x) => x !== id);
    if (rec.progress) delete rec.progress[id];
  }
  return data;
}
