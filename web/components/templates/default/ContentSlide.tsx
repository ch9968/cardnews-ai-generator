"use client";

import { T } from "@/lib/theme";
import type { SlideProps } from "@/components/templates/types";

export function ContentSlide({
  slide,
  editing,
  onUpdate,
  slideIndex,
  designConfig,
}: SlideProps) {
  const gradient = `linear-gradient(${slide.gradient_angle}deg, ${slide.gradient_from}, ${slide.gradient_to})`;
  const hasImage = !!slide.image_url;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        fontFamily: designConfig.font_family || "'Pretendard', sans-serif",
        position: "relative",
      }}
    >
      {/* 상단 이미지 영역 (60%) */}
      <div
        style={{
          height: "60%",
          flexShrink: 0,
          position: "relative",
          background: hasImage ? "#000" : gradient,
          overflow: "hidden",
        }}
      >
        {hasImage && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: `url(${slide.image_url})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              opacity: 0.6,
            }}
          />
        )}
        {/* 하단 페이드: 이미지→흰색 자연 전환 */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: "40%",
            background:
              "linear-gradient(to top, #fff 0%, transparent 100%)",
            pointerEvents: "none",
          }}
        />
      </div>

      {/* 번호 배지 — 이미지/텍스트 경계에 위치, 사진 위로 올라옴 */}
      <div
        style={{
          position: "absolute",
          top: "calc(60% - 36px)",
          left: 50,
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            background: designConfig.accent_color,
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 30,
            fontWeight: 700,
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          }}
        >
          {slideIndex}
        </div>
      </div>

      {/* 하단 텍스트 영역 (40%) */}
      <div
        style={{
          height: "40%",
          flexShrink: 0,
          background: "#fff",
          padding: "24px 50px 50px",
          display: "flex",
          flexDirection: "column",
          gap: 24,
          overflow: "hidden",
          position: "relative",
        }}
      >
        {/* 제목 */}
        {editing ? (
          <textarea
            value={slide.heading}
            onChange={(e) => onUpdate("heading", e.target.value)}
            style={{
              marginTop: 40,
              background: T.bg,
              border: `1px dashed ${T.border}`,
              borderRadius: 16,
              padding: "16px 24px",
              width: "100%",
              boxSizing: "border-box",
              color: "#1A1A1A",
              fontSize: 42,
              fontWeight: 800,
              lineHeight: 1.4,
              outline: "none",
              resize: "none",
              fontFamily: "inherit",
              minHeight: 112,
            }}
          />
        ) : (
          <div
            style={{
              marginTop: 40,
              color: "#1A1A1A",
              fontSize: 42,
              fontWeight: 800,
              lineHeight: 1.4,
              whiteSpace: "pre-line",
            }}
          >
            {slide.heading}
          </div>
        )}

        {/* 본문 */}
        {editing ? (
          <textarea
            value={slide.body ?? ""}
            onChange={(e) => onUpdate("body", e.target.value)}
            style={{
              background: T.bg,
              border: `1px dashed ${T.border}`,
              borderRadius: 16,
              padding: "16px 24px",
              width: "100%",
              boxSizing: "border-box",
              color: "#4A4A4A",
              fontSize: 28,
              fontWeight: 400,
              lineHeight: 1.8,
              outline: "none",
              resize: "none",
              fontFamily: "inherit",
              flex: 1,
            }}
          />
        ) : (
          <div
            style={{
              color: "#4A4A4A",
              fontSize: 28,
              fontWeight: 400,
              lineHeight: 1.8,
              whiteSpace: "pre-wrap",
            }}
          >
            {slide.body}
          </div>
        )}
      </div>
    </div>
  );
}
