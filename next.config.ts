import type { NextConfig } from "next";

// 모든 응답에 붙는 보안 헤더 (보안 점검 3순위 — 방어 심층화)
const securityHeaders = [
  // 다른 사이트가 이 앱을 iframe에 넣어 사칭 페이지로 재포장하는 것 방지
  { key: "X-Frame-Options", value: "DENY" },
  // 브라우저가 파일 종류를 멋대로 추측해서 실행하는 것 방지
  { key: "X-Content-Type-Options", value: "nosniff" },
  // 다른 사이트로 이동할 때 주소(경로)를 흘리지 않게
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // 항상 HTTPS로만 접속 (Vercel이 HTTPS를 제공하므로 안전하게 켤 수 있음)
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  // 이 앱은 카메라·마이크·위치를 쓰지 않는다고 브라우저에 선언
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // 외부 도메인의 스크립트·이미지 차단 (Next.js 동작에 필요한 인라인만 허용)
  // 개발 모드에서만 'unsafe-eval' 허용 — next dev의 소스맵·핫리로드가 eval을 쓴다
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${
        process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""
      }`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "connect-src 'self'",
      "font-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
