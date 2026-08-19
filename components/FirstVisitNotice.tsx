"use client";

import { useEffect, useState } from "react";

// 첫 방문 시 한 번만 보여주는 데이터 안내 창 (PRD 8장·9장 — "앱이 고장났다"는 오해 예방)
const SEEN_KEY = "wellness-intro-seen";

export default function FirstVisitNotice() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // localStorage는 브라우저에서만 읽을 수 있어서 화면이 뜬 뒤에 확인한다
    // (서버 렌더링과 첫 화면을 맞추기 위한 1회 확인 — 의도된 패턴이라 경고를 끈다)
    if (!localStorage.getItem(SEEN_KEY)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShow(true);
    }
  }, []);

  if (!show) return null;

  const close = () => {
    localStorage.setItem(SEEN_KEY, "1");
    setShow(false);
  };

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 px-5">
      <div className="w-full max-w-[380px] rounded-2xl bg-white p-6 text-center">
        <p className="text-xl font-bold">잠깐, 알려드려요 🌱</p>
        <p className="mt-3 leading-relaxed">
          기록은 이 폰(브라우저)에만 저장되며, 폰을 바꾸거나 브라우저 데이터를
          지우면 사라져요.
        </p>
        <button
          type="button"
          onClick={close}
          className="btn-big mt-5 w-full bg-accent text-foreground"
        >
          확인했어요
        </button>
      </div>
    </div>
  );
}
