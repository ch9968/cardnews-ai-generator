"use client";

import { T } from "@/lib/theme";
import type { SlideProps } from "@/components/templates/types";

// 슬라이드 ID 기반으로 아이콘 인덱스 결정 (안정적, 매번 같은 아이콘)
function pickIconIndex(id: string): number {
  const hex = id.replace(/-/g, "");
  return parseInt(hex[0] ?? "0", 16) % ICONS.length;
}

// 6가지 The Grant AI 스타일 데코레이티브 아이콘 (인라인 SVG)
// Figma와 동일한 포지션/회전으로 렌더링됨 (rotate 8.39° + 11.8° 중첩)
const ICONS: ((accent: string) => React.ReactNode)[] = [
  // 0: 4-pointed sparkle — Figma 원본 스타일
  (accent) => (
    <svg
      viewBox="0 0 120 148"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ position: "absolute", width: "100%", height: "100%" }}
    >
      <path
        d="M60 0 C53 42 53 42 0 74 C53 106 53 106 60 148 C67 106 67 106 120 74 C67 42 67 42 60 0Z"
        fill={accent}
      />
      <path
        d="M60 22 C55 52 55 52 22 74 C55 96 55 96 60 126 C65 96 65 96 98 74 C65 52 65 52 60 22Z"
        fill={accent}
        opacity="0.25"
      />
      <circle cx="106" cy="28" r="14" fill={accent} opacity="0.45" />
    </svg>
  ),

  // 1: 6-pointed burst — 에너지/성장
  (accent) => (
    <svg
      viewBox="0 0 120 148"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ position: "absolute", width: "100%", height: "100%" }}
    >
      <path
        d="M60 0 L68 42 L104 20 L82 54 L120 62 L82 74 L104 108 L68 86 L60 128 L52 86 L16 108 L38 74 L0 62 L38 54 L16 20 L52 42 Z"
        fill={accent}
      />
      <path
        d="M60 22 L65 48 L88 35 L73 57 L98 63 L73 74 L88 96 L65 83 L60 108 L55 83 L32 96 L47 74 L22 63 L47 57 L32 35 L55 48 Z"
        fill={accent}
        opacity="0.2"
      />
      <circle cx="100" cy="32" r="12" fill={accent} opacity="0.5" />
    </svg>
  ),

  // 2: 다이아몬드 레이어 — 정밀/전략
  (accent) => (
    <svg
      viewBox="0 0 120 148"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ position: "absolute", width: "100%", height: "100%" }}
    >
      <path d="M60 8 L112 74 L60 140 L8 74 Z" fill={accent} />
      <path d="M60 28 L96 74 L60 120 L24 74 Z" fill={accent} opacity="0.3" />
      <path d="M60 48 L80 74 L60 100 L40 74 Z" fill={accent} opacity="0.6" />
      <circle cx="108" cy="24" r="10" fill={accent} opacity="0.55" />
      <circle cx="100" cy="12" r="6" fill={accent} opacity="0.35" />
    </svg>
  ),

  // 3: 라이트닝 볼트 — 임팩트/돌파
  (accent) => (
    <svg
      viewBox="0 0 120 148"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ position: "absolute", width: "100%", height: "100%" }}
    >
      <path
        d="M80 0 L28 72 L58 72 L40 148 L92 60 L62 60 Z"
        fill={accent}
        strokeLinejoin="round"
      />
      <path
        d="M80 12 L36 76 L60 76 L44 136 L84 68 L60 68 Z"
        fill={accent}
        opacity="0.25"
      />
      <circle cx="104" cy="30" r="13" fill={accent} opacity="0.4" />
    </svg>
  ),

  // 4: 헥사곤 패턴 — 체계/시스템
  (accent) => (
    <svg
      viewBox="0 0 120 148"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ position: "absolute", width: "100%", height: "100%" }}
    >
      <path
        d="M60 4 L108 32 L108 88 L60 116 L12 88 L12 32 Z"
        fill={accent}
      />
      <path
        d="M60 22 L94 42 L94 82 L60 102 L26 82 L26 42 Z"
        fill={accent}
        opacity="0.3"
      />
      <path
        d="M60 40 L80 52 L80 78 L60 90 L40 78 L40 52 Z"
        fill="white"
        opacity="0.15"
      />
      <circle cx="108" cy="24" r="11" fill={accent} opacity="0.5" />
    </svg>
  ),

  // 5: 추상 별 구름 — 창의/혁신
  (accent) => (
    <svg
      viewBox="0 0 120 148"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ position: "absolute", width: "100%", height: "100%" }}
    >
      <ellipse cx="60" cy="74" rx="52" ry="66" fill={accent} />
      <path
        d="M60 8 C53 42 30 42 8 74 C30 106 53 106 60 140 C67 106 90 106 112 74 C90 42 67 42 60 8Z"
        fill={accent}
      />
      <ellipse cx="60" cy="74" rx="32" ry="42" fill={accent} opacity="0.3" />
      <circle cx="106" cy="26" r="14" fill={accent} opacity="0.5" />
    </svg>
  ),
];

export function CoverSlide({
  slide,
  editing,
  onUpdate,
  designConfig,
}: SlideProps) {
  const accent = designConfig.accent_color || "#7056F6";
  const iconIndex = pickIconIndex(slide.id);
  const IconSvg = ICONS[iconIndex];

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        backgroundImage:
          "linear-gradient(145deg, rgb(237,233,255) 0%, rgb(245,243,255) 40%, rgb(255,255,255) 100%)",
        fontFamily: designConfig.font_family || "'Pretendard', sans-serif",
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      {/* design-gradient2: 256×256, left=-80, top=-80, opacity 5% */}
      <div
        style={{
          position: "absolute",
          top: -80,
          left: -80,
          width: 256,
          height: 256,
          borderRadius: 9999,
          background: accent,
          opacity: 0.05,
          filter: "blur(32px)",
          pointerEvents: "none",
        }}
      />
      {/* design-gradient1: 843×886, left=-206, top=-177, opacity 10% */}
      <div
        style={{
          position: "absolute",
          top: -177,
          left: -206,
          width: 843,
          height: 886,
          borderRadius: 9999,
          background: accent,
          opacity: 0.1,
          filter: "blur(50px)",
          pointerEvents: "none",
        }}
      />

      {/* always-different-icon — Figma 구조 그대로 (이중 회전) */}
      <div
        style={{
          position: "absolute",
          left: 428,
          top: -177,
          width: 863.81,
          height: 926.95,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            transform: "rotate(8.39deg)",
            flexShrink: 0,
            width: 751.351,
            height: 826.205,
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 809.693,
              height: 928.598,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                transform: "rotate(11.8deg)",
                flexShrink: 0,
                position: "relative",
                width: 657.722,
                height: 811.262,
              }}
            >
              {slide.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={slide.image_url}
                  alt=""
                  style={{
                    position: "absolute",
                    width: "100%",
                    height: "100%",
                    objectFit: "contain",
                  }}
                />
              ) : (
                IconSvg(accent)
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 콘텐츠 컨테이너 — bottom:128, left:70, right:10, gap:72 */}
      <div
        style={{
          position: "absolute",
          bottom: 128,
          left: 70,
          right: 10,
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 72,
        }}
      >
        {/* 액센트 바: 222×14 */}
        <div
          style={{
            width: 222,
            height: 14,
            borderRadius: 9999,
            background: accent,
            flexShrink: 0,
          }}
        />

        {/* Heading — h=435, fontSize=108, lineHeight=145px */}
        <div
          style={{
            height: 435,
            flexShrink: 0,
            overflow: "hidden",
          }}
        >
          {editing ? (
            <textarea
              value={slide.heading}
              onChange={(e) => onUpdate("heading", e.target.value)}
              style={{
                background: T.bg,
                border: `1px dashed ${T.border}`,
                borderRadius: 16,
                padding: "12px 16px",
                width: "100%",
                height: "100%",
                boxSizing: "border-box",
                color: "#111827",
                fontSize: 108,
                fontWeight: 700,
                lineHeight: "145px",
                letterSpacing: -0.9,
                outline: "none",
                resize: "none",
                fontFamily: "inherit",
              }}
            />
          ) : (
            <div
              style={{
                color: "#111827",
                fontSize: 108,
                fontWeight: 700,
                lineHeight: "145px",
                letterSpacing: -0.9,
                wordBreak: "keep-all",
                whiteSpace: "pre-line",
              }}
            >
              {slide.heading}
            </div>
          )}
        </div>

        {/* Sub-Heading — h=140, fontSize=48, lineHeight=70px */}
        <div
          style={{
            height: 140,
            flexShrink: 0,
            overflow: "hidden",
          }}
        >
          {editing ? (
            <textarea
              value={slide.body ?? ""}
              onChange={(e) => onUpdate("body", e.target.value)}
              placeholder="부제목을 입력하세요"
              style={{
                background: T.bg,
                border: `1px dashed ${T.border}`,
                borderRadius: 16,
                padding: "8px 12px",
                width: "100%",
                height: "100%",
                boxSizing: "border-box",
                color: "#6b7280",
                fontSize: 42,
                fontWeight: 500,
                lineHeight: "62px",
                outline: "none",
                resize: "none",
                fontFamily: "inherit",
              }}
            />
          ) : (
            <div
              style={{
                color: "#6b7280",
                fontSize: 42,
                fontWeight: 500,
                lineHeight: "62px",
              }}
            >
              {slide.body}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
