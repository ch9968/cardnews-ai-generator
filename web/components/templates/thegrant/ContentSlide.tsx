"use client";

import { T } from "@/lib/theme";
import type { SlideProps } from "@/components/templates/types";

// Figma ContentSlide (18:111) — 1080×1350px 캔버스 기준
// 내부 프레임: left=100, top=100, w=880, h=1150
//   writing-part: h=555, gap=32
//     top-part: h=261 (tag h=70 + gap=11 + heading h=180)
//     bottom-part: h=262 (body text)
//   icon-or-image-part: h=595

export function ContentSlide({
  slide,
  editing,
  onUpdate,
  slideIndex,
  designConfig,
}: SlideProps) {
  const accent = designConfig.accent_color || "#7056F6";
  const hasImage = !!slide.image_url;
  const tagLabel =
    slide.category_tag || `How to ${String(slideIndex).padStart(2, "0")}`;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        background: "#fff",
        fontFamily: designConfig.font_family || "'Pretendard', sans-serif",
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      {/* 배경 블러 원 — Figma: top=-222, left=-291, 1047×1034, opacity 10%, blur 50px */}
      {/* zIndex: 0 으로 명시해서 콘텐츠(zIndex:1) 뒤에 위치 */}
      <div
        style={{
          position: "absolute",
          top: -222,
          left: -291,
          width: 1047,
          height: 1034,
          borderRadius: 9999,
          background: accent,
          opacity: 0.1,
          filter: "blur(50px)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      {/* 콘텐츠 프레임: 100px padding, 880×1150 */}
      <div
        style={{
          position: "absolute",
          top: 100,
          left: 100,
          width: 880,
          height: 1150,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          zIndex: 1,
        }}
      >
        {/* 텍스트 영역 — h=555, flex-col, gap=32 */}
        <div
          style={{
            height: 555,
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            gap: 32,
          }}
        >
          {/* top-part: tag + heading = h=261 */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 11,
            }}
          >
            {/* 태그 — h=70, fontSize=48, fontWeight=700 */}
            <div
              style={{
                height: 70,
                display: "flex",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  color: accent,
                  fontSize: 48,
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                {tagLabel}
              </div>
            </div>

            {/* 제목 — h=180, fontSize=63, lineHeight=90px */}
            <div
              style={{
                height: 180,
                display: "flex",
                alignItems: "center",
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
                    padding: "16px 20px",
                    width: "100%",
                    height: "100%",
                    boxSizing: "border-box",
                    color: "#111827",
                    fontSize: 63,
                    fontWeight: 700,
                    lineHeight: "90px",
                    outline: "none",
                    resize: "none",
                    fontFamily: "inherit",
                  }}
                />
              ) : (
                <div
                  style={{
                    color: "#111827",
                    fontSize: 63,
                    fontWeight: 700,
                    lineHeight: "90px",
                    wordBreak: "keep-all",
                    whiteSpace: "pre-line",
                  }}
                >
                  {slide.heading}
                </div>
              )}
            </div>
          </div>

          {/* 본문 — h=262, fontSize=36, lineHeight=60px */}
          <div
            style={{
              height: 262,
              display: "flex",
              alignItems: "flex-start",
              overflow: "hidden",
            }}
          >
            {editing ? (
              <textarea
                value={slide.body ?? ""}
                onChange={(e) => onUpdate("body", e.target.value)}
                placeholder="본문 내용을 입력하세요"
                style={{
                  background: T.bg,
                  border: `1px dashed ${T.border}`,
                  borderRadius: 16,
                  padding: "16px 20px",
                  width: "100%",
                  height: "100%",
                  boxSizing: "border-box",
                  color: "#6b7280",
                  fontSize: 36,
                  fontWeight: 400,
                  lineHeight: "60px",
                  outline: "none",
                  resize: "none",
                  fontFamily: "inherit",
                }}
              />
            ) : (
              <div
                style={{
                  color: "#6b7280",
                  fontSize: 36,
                  fontWeight: 400,
                  lineHeight: "60px",
                  wordBreak: "keep-all",
                  overflow: "hidden",
                  display: "-webkit-box",
                  WebkitLineClamp: 4,
                  WebkitBoxOrient: "vertical",
                }}
              >
                {slide.body}
              </div>
            )}
          </div>
        </div>

        {/* 이미지/플레이스홀더 — h=595 */}
        <div
          style={{
            flex: 1,
            borderRadius: 16,
            overflow: "hidden",
            background: hasImage ? undefined : `linear-gradient(135deg, rgba(112,86,246,0.06) 0%, rgba(112,86,246,0.02) 100%)`,
            border: hasImage ? undefined : `1px solid rgba(112,86,246,0.08)`,
          }}
        >
          {hasImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={slide.image_url!}
              alt="slide"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
