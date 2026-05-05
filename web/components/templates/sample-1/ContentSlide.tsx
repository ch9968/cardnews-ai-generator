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
        flexDirection: "row",
        fontFamily: designConfig.font_family || "'Pretendard', sans-serif",
        position: "relative",
        background: "#fff",
        overflow: "hidden",
      }}
    >
      {/* 배경 이미지 — 전체 흐림 처리 */}
      {hasImage && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url(${slide.image_url})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: "blur(20px) brightness(0.15)",
            transform: "scale(1.1)",
          }}
        />
      )}
      {/* 배경 없을 때 그라디언트 */}
      {!hasImage && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: gradient,
            opacity: 0.08,
          }}
        />
      )}

      {/* 좌측 수직 액센트 바 */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 10,
          background: designConfig.accent_color,
          zIndex: 2,
        }}
      />

      {/* 메인 콘텐츠 */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "60px 70px 60px 80px",
          width: "100%",
          boxSizing: "border-box",
          gap: 36,
        }}
      >
        {/* 슬라이드 번호 + 헤딩 행 */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 28,
          }}
        >
          {/* 작은 숫자 뱃지 */}
          <div
            style={{
              flexShrink: 0,
              width: 52,
              height: 52,
              borderRadius: 14,
              background: designConfig.accent_color,
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 24,
              fontWeight: 700,
              marginTop: 6,
            }}
          >
            {slideIndex}
          </div>

          {/* 제목 */}
          {editing ? (
            <textarea
              value={slide.heading}
              onChange={(e) => onUpdate("heading", e.target.value)}
              style={{
                background: T.bg,
                border: `1px dashed ${T.border}`,
                borderRadius: 16,
                padding: "16px 24px",
                flex: 1,
                boxSizing: "border-box",
                color: hasImage ? "#fff" : "#1A1A1A",
                fontSize: 46,
                fontWeight: 800,
                lineHeight: 1.3,
                outline: "none",
                resize: "none",
                fontFamily: "inherit",
                minHeight: 120,
              }}
            />
          ) : (
            <div
              style={{
                flex: 1,
                color: hasImage ? "#fff" : "#1A1A1A",
                fontSize: 46,
                fontWeight: 800,
                lineHeight: 1.3,
                whiteSpace: "pre-line",
              }}
            >
              {slide.heading}
            </div>
          )}
        </div>

        {/* 구분선 */}
        <div
          style={{
            height: 2,
            background: hasImage
              ? "rgba(255,255,255,0.2)"
              : `linear-gradient(to right, ${designConfig.accent_color}40, transparent)`,
            marginLeft: 80,
          }}
        />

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
              color: hasImage ? "rgba(255,255,255,0.85)" : "#4A4A4A",
              fontSize: 28,
              fontWeight: 400,
              lineHeight: 1.9,
              outline: "none",
              resize: "none",
              fontFamily: "inherit",
              flex: 1,
              marginLeft: 80,
            }}
          />
        ) : (
          <div
            style={{
              color: hasImage ? "rgba(255,255,255,0.85)" : "#4A4A4A",
              fontSize: 28,
              fontWeight: 400,
              lineHeight: 1.9,
              whiteSpace: "pre-wrap",
              marginLeft: 80,
            }}
          >
            {slide.body}
          </div>
        )}
      </div>
    </div>
  );
}
