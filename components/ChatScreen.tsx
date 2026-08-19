"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import {
  MAX_HABITS,
  addHabit,
  ensureToday,
  loadData,
  saveData,
} from "@/lib/habits";
import {
  countOneChat,
  getTodayCount,
  isDailyLimitReached,
} from "@/lib/chatLimit";
import Bubble from "@/components/Bubble";
import ReplyText from "@/components/ReplyText";

// 상담 채팅 화면 UI — 말풍선·예시 질문·입력창, /api/chat 연동 (DESIGN ②, PLAN 작업 7·8)
// 대화 맥락은 이 컴포넌트의 상태에만 있어서 화면을 닫으면 사라진다 — 어디에도 저장하지 않는다 (PRD 8장)

type Message = {
  id: number; // 화면 표시·습관 버튼 상태 관리용 고유 번호 (인덱스는 재시도로 배열이 줄면 밀린다)
  role: "user" | "assistant";
  content: string;
  error?: boolean; // 연결 오류 안내 말풍선 (다시 시도 대상)
  emergency?: boolean; // 응급 안내 — 빨강/주황으로 강조 (DESIGN 공통 디자인 기준)
  notice?: boolean; // 오류·횟수 안내 등 화면용 말풍선 — AI에게 보내는 대화 맥락에서 제외
  habitIdeas?: string[]; // 해결책 중 습관으로 등록할 만한 것 — 답변 아래 등록 버튼으로 표시
};

// 처음 열면 보여주는 예시 질문 3개 (PRD 5장)
const EXAMPLES = [
  "무릎이 계단 내려갈 때 시큰거려요",
  "요즘 잠들기가 힘들어요",
  "속이 자주 더부룩해요",
];

// 오류 code별 화면 문구 — 화면이 code를 보고 문구를 고른다 (DESIGN "/api/chat 명세")
const CODE_MESSAGES: Record<string, string> = {
  DAILY_LIMIT: "오늘 상담 횟수를 모두 사용했어요. 내일 다시 이용해주세요.",
  GLOBAL_LIMIT: "오늘은 상담이 많아 잠시 쉬어가요. 내일 다시 만나요.",
  AI_ERROR: "지금 연결이 잠깐 어려워요. 잠시 후 다시 시도해주세요.",
};

export default function ChatScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  // 연결 오류가 났을 때, [다시 시도]로 재전송할 대화 내용을 기억해 둔다 (PRD 9장)
  const [retryFor, setRetryFor] = useState<Message[] | null>(null);
  // 대화 맨 아래 지점 — 새 말풍선이 생기면 여기로 자동 스크롤한다
  const bottomRef = useRef<HTMLDivElement>(null);
  // 습관 등록 버튼의 처리 결과 안내 (키: "메시지 고유번호:습관이름")
  const [habitStatus, setHabitStatus] = useState<Record<string, string>>({});
  // 메시지 고유 번호 발급기
  const nextIdRef = useRef(1);
  const newId = () => nextIdRef.current++;

  // 해결책을 탭 한 번에 습관으로 등록한다 — 습관 화면과 같은 localStorage 데이터 사용 (PRD 데이터 원칙)
  const registerHabit = (key: string, name: string) => {
    const d = ensureToday(loadData());
    if (d.habits.some((h) => h.name === name)) {
      setHabitStatus((prev) => ({ ...prev, [key]: "이미 등록돼 있어요 🌱" }));
      return;
    }
    if (d.habits.length >= MAX_HABITS) {
      setHabitStatus((prev) => ({
        ...prev,
        [key]: `습관은 최대 ${MAX_HABITS}개까지예요. 습관 화면에서 하나를 정리한 뒤 등록해 보세요.`,
      }));
      return;
    }
    addHabit(d, name, 1);
    saveData(d);
    setHabitStatus((prev) => ({
      ...prev,
      [key]: `✅ '${name}' 습관으로 등록했어요! 오늘부터 체크해 보세요.`,
    }));
  };

  // 새 말풍선(질문·답변·생각 중 표시)이 화면 밖에 생기면 사용자가 답이 온 줄 모른다
  // → 대화가 갱신될 때마다 최신 말풍선이 보이게 따라 내려간다
  useEffect(() => {
    if (messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [messages, loading]);

  const ERROR_MESSAGE = "지금 연결이 잠깐 어려워요. 잠시 후 다시 시도해주세요.";

  // 서버(/api/chat)를 실제로 부르는 부분 — 보내기와 다시 시도가 함께 쓴다
  const callApi = async (nextMessages: Message[]) => {
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // 대화 맥락은 최근 10턴만 전송 (DESIGN)
          // 오류·횟수 안내(notice) 같은 화면용 말풍선은 AI 맥락에 섞이지 않게 빼고 보낸다
          messages: nextMessages
            .filter((m) => !m.notice)
            .slice(-10)
            .map((m) => ({ role: m.role, content: m.content })),
          // 서버도 하루 10회를 한 번 더 확인할 수 있게 오늘 사용 횟수를 함께 보낸다 (DESIGN 명세)
          todayCount: getTodayCount(),
        }),
      });
      const json = await res.json();

      // 성공 판정은 HTTP 상태(res.ok)와 응답 내용 둘 다 본다 (DESIGN 명세의 상태 코드도 계약의 일부)
      if (res.ok && json?.data?.reply) {
        // 성공했을 때만 오늘 사용 횟수를 1회로 센다 (오류난 시도는 세지 않음)
        countOneChat();
        setMessages((prev) => [
          ...prev,
          {
            id: newId(),
            role: "assistant",
            content: json.data.reply,
            emergency: json.data.emergency === true,
            habitIdeas: Array.isArray(json.data.habitIdeas)
              ? json.data.habitIdeas.filter((x: unknown) => typeof x === "string")
              : undefined,
          },
        ]);
        setRetryFor(null);
        return;
      }

      // 서버가 보낸 오류 — 화면이 code를 보고 상황별 문구를 고른다 (DESIGN 명세)
      // 사전에 없는 code(INVALID_INPUT 등)는 서버가 보낸 문구를 그대로 보여준다
      // 연결 오류(AI_ERROR)만 다시 시도가 의미 있다 (횟수 제한·입력 오류는 다시 시도해도 결과가 같음)
      const code = json?.error?.code as string | undefined;
      const serverMessage =
        typeof json?.error?.message === "string" ? json.error.message : null;
      const canRetry = code === "AI_ERROR" || !code;
      setMessages((prev) => [
        ...prev,
        {
          id: newId(),
          role: "assistant",
          // ||를 써서 code나 문구가 빈 문자열이어도 항상 기본 문구로 폴백된다
          content:
            (code && CODE_MESSAGES[code]) || serverMessage || ERROR_MESSAGE,
          error: canRetry,
          notice: true,
        },
      ]);
      setRetryFor(canRetry ? nextMessages : null);
    } catch {
      // 네트워크 자체가 끊긴 경우 (PRD 9장 — 사용자 잘못이 아니라는 느낌의 문구)
      setMessages((prev) => [
        ...prev,
        {
          id: newId(),
          role: "assistant",
          content: ERROR_MESSAGE,
          error: true,
          notice: true,
        },
      ]);
      setRetryFor(nextMessages);
    } finally {
      setLoading(false);
    }
  };

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    // 하루 10회 제한 — 넘으면 API를 부르지 않고 바로 안내한다 (PRD 5장, DAILY_LIMIT 문구)
    if (isDailyLimitReached()) {
      setMessages((prev) => [
        ...prev,
        { id: newId(), role: "user", content: trimmed },
        {
          id: newId(),
          role: "assistant",
          content: CODE_MESSAGES.DAILY_LIMIT,
          notice: true,
        },
      ]);
      setInput("");
      // 직전 연결 오류의 [다시 시도] 버튼이 남지 않게 함께 정리한다
      setRetryFor(null);
      return;
    }

    const nextMessages: Message[] = [
      ...messages,
      { id: newId(), role: "user", content: trimmed },
    ];
    setMessages(nextMessages);
    setInput("");
    setRetryFor(null);
    void callApi(nextMessages);
  };

  // 오류 말풍선을 지우고, 실패했던 질문 그대로 다시 보낸다
  const retry = () => {
    if (!retryFor || loading) return;
    setMessages(retryFor);
    void callApi(retryFor);
  };

  return (
    <div className="flex min-h-[70vh] flex-col gap-4">
      {/* 개인정보·의료 면책 안내 (PRD 8장) — 글자는 본문 기본 18px 그대로 (DESIGN) */}
      {/* 건강정보는 민감정보라 해외 AI로 전송된다는 사실도 함께 알린다 (보안 점검 7순위) */}
      <div className="rounded-2xl bg-white/70 px-4 py-3 text-center">
        <p>상담 내용은 답변을 만들기 위해 해외 AI 서비스(OpenAI)로 전송되고, 그 외에는 저장되지 않아요.</p>
        <p>이 앱은 의학적 진단을 대신하지 않습니다.</p>
      </div>

      {/* 대화 영역 */}
      <div className="flex flex-1 flex-col gap-3">
        {messages.length === 0 ? (
          <>
            <p className="text-center">어떤 건강 고민이 있으세요?</p>
            <p className="text-center">아래 예시를 탭하거나 직접 입력해 보세요.</p>
            <div className="flex flex-col gap-3">
              {EXAMPLES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => send(q)}
                  className="btn-big border-2 border-accent bg-white"
                >
                  {q}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            {messages.map((m) => (
              <Fragment key={m.id}>
                <Bubble role={m.role} emergency={m.emergency} error={m.error}>
                  {/* AI 답변만 아이콘 제목·번호를 굵게 꾸민다 (내 질문·오류 안내는 그대로) */}
                  {m.role === "assistant" && !m.notice ? (
                    <ReplyText text={m.content} />
                  ) : (
                    m.content
                  )}
                </Bubble>
                {/* 해결책 → 습관 등록 버튼: 탭 한 번이면 습관 체크 목록에 들어간다 (DESIGN ②) */}
                {m.role === "assistant" && !m.notice && m.habitIdeas && m.habitIdeas.length > 0 && (
                  <div className="flex max-w-[85%] flex-col gap-2 self-start">
                    {m.habitIdeas.map((idea) => {
                      const key = `${m.id}:${idea}`;
                      const status = habitStatus[key];
                      return status ? (
                        <p key={idea} className="px-2">
                          {status}
                        </p>
                      ) : (
                        <button
                          key={idea}
                          type="button"
                          onClick={() => registerHabit(key, idea)}
                          className="min-h-[56px] rounded-full border-2 border-accent bg-white px-5 font-bold"
                        >
                          ➕ &lsquo;{idea}&rsquo; 습관으로 등록하기
                        </button>
                      );
                    })}
                  </div>
                )}
              </Fragment>
            ))}
            {loading && <Bubble role="assistant">생각 중이에요…</Bubble>}
            {retryFor && !loading && (
              <button
                type="button"
                onClick={retry}
                className="btn-big bg-accent text-foreground"
              >
                🔄 다시 시도
              </button>
            )}
            {/* 자동 스크롤이 도착하는 지점 (화면에는 보이지 않음) */}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* 입력 영역 + 음성 입력 팁 (PRD 6장 — 앱 자체 음성 버튼 대신 키보드 팁 안내) */}
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              // 한글 입력기가 글자를 조합하는 중에 누른 Enter(확정용)는 전송으로 처리하지 않는다
              if (e.key === "Enter" && !e.nativeEvent.isComposing) send(input);
            }}
            placeholder="고민을 입력해 주세요"
            maxLength={1000}
            className="min-h-[56px] w-0 flex-1 rounded-2xl border-2 border-accent bg-white px-4"
          />
          <button
            type="button"
            onClick={() => send(input)}
            className="btn-big bg-accent px-5 text-foreground"
          >
            보내기
          </button>
        </div>
        <p className="text-center">
          💡 키보드의 마이크 버튼을 누르면 말로 입력할 수 있어요
        </p>
      </div>
    </div>
  );
}
