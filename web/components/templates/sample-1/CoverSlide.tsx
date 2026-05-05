"use client";

import { T } from "@/lib/theme";
import type { SlideProps } from "@/components/templates/types";

export function CoverSlide({
  slide,
  editing,
  onUpdate,
  totalSlides,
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
        position: "relative",
        background: gradient,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: designConfig.font_family || "'Pretendard', sans-serif",
        overflow: "hidden",
      }}
    >
      {/* 배경 이미지 — 블러 처리된 전체 배경 */}
      {hasImage && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: `url(${slide.image_url})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              filter: "blur(8px) brightness(0.4)",
              transform: "scale(1.05)",
            }}
          />
          {/* 그라디언트 오버레이 */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(160deg, ${slide.gradient_from}CC 0%, ${slide.gradient_to}99 100%)`,
            }}
          />
        </>
      )}

      {/* 브랜드명 (상단) */}
      {designConfig.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={designConfig.logo_url}
          alt="brand logo"
          style={{
            position: "absolute",
            top: 40,
            left: 0,
            right: 0,
            margin: "0 auto",
            height: 40,
            objectFit: "contain",
            opacity: 0.9,
          }}
        />
      ) : null}

      {/* 중앙 콘텐츠 영역 */}
      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          padding: "0 80px",
          gap: 32,
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        {/* 카테고리 태그 */}
        {editing ? (
          <input
            value={slide.category_tag ?? ""}
            onChange={(e) => onUpdate("category_tag", e.target.value)}
            placeholder="카테고리 (예: AI TREND)"
            style={{
              background: "rgba(255,255,255,0.15)",
              border: "1px dashed rgba(255,255,255,0.6)",
              borderRadius: 8,
              padding: "8px 24px",
              color: "#fff",
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 3,
              textTransform: "uppercase" as const,
              outline: "none",
              fontFamily: "inherit",
              textAlign: "center",
            }}
          />
        ) : (
          slide.category_tag && (
            <span
              style={{
                color: "rgba(255,255,255,0.85)",
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: 4,
                textTransform: "uppercase" as const,
              }}
            >
              {slide.category_tag}
            </span>
          )
        )}

        {/* 제목 */}
        {editing ? (
          <textarea
            value={slide.heading}
            onChange={(e) => onUpdate("heading", e.target.value)}
            style={{
              background: "rgba(255,255,255,0.1)",
              border: "1px dashed rgba(255,255,255,0.5)",
              borderRadius: 16,
              padding: "20px 28px",
              width: "100%",
              boxSizing: "border-box",
              color: "#fff",
              fontSize: 58,
              fontWeight: 900,
              lineHeight: 1.25,
              outline: "none",
              resize: "none",
              fontFamily: "inherit",
              minHeight: 160,
              textAlign: "center",
            }}
          />
        ) : (
          <div
            style={{
              color: "#fff",
              fontSize: 58,
              fontWeight: 900,
              lineHeight: 1.25,
              textShadow: "0 2px 20px rgba(0,0,0,0.3)",
              whiteSpace: "pre-line",
            }}
          >
            {slide.heading}
          </div>
        )}
      </div>

      {/* 하단 카테고리 스트라이프 */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 8,
          background: designConfig.category_tag_color,
        }}
      />

    </div>
  );
}
