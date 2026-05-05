"use client";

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
        background: hasImage ? "#000" : gradient,
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-end",
        fontFamily: designConfig.font_family || "'Pretendard', sans-serif",
      }}
    >
      {/* 배경 이미지 (캡처 호환: background-image 사용) */}
      {hasImage && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage: `url(${slide.image_url})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            opacity: 0.7,
          }}
        />
      )}

      {/* 하단 그라디언트 오버레이 (가독성) */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "60%",
          background:
            "linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 100%)",
          pointerEvents: "none",
        }}
      />

      {/* 하단 텍스트 영역 */}
      <div
        style={{
          position: "relative",
          padding: "0 60px 120px",
          zIndex: 1,
        }}
      >
        {/* 카테고리 태그 */}
        {editing ? (
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
            <div
              style={{
                width: 6,
                height: 48,
                background: designConfig.category_tag_color,
                borderRadius: 3,
              }}
            />
            <input
              value={slide.category_tag ?? ""}
              onChange={(e) => onUpdate("category_tag", e.target.value)}
              placeholder="카테고리 (예: AI TREND)"
              style={{
                background: "rgba(255,255,255,0.15)",
                border: "1px dashed rgba(255,255,255,0.5)",
                borderRadius: 12,
                padding: "8px 20px",
                color: "#fff",
                fontSize: 42,
                fontWeight: 700,
                letterSpacing: 2,
                outline: "none",
                fontFamily: "inherit",
              }}
            />
          </div>
        ) : (
          slide.category_tag && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 20,
              }}
            >
              <div
                style={{
                  width: 6,
                  height: 48,
                  background: designConfig.category_tag_color,
                  borderRadius: 3,
                }}
              />
              <span
                style={{
                  color: "#fff",
                  fontSize: 42,
                  fontWeight: 700,
                  letterSpacing: 2,
                }}
              >
                {slide.category_tag}
              </span>
            </div>
          )
        )}

        {/* 제목 */}
        {editing ? (
          <textarea
            value={slide.heading}
            onChange={(e) => onUpdate("heading", e.target.value)}
            style={{
              background: "rgba(255,255,255,0.15)",
              border: "1px dashed rgba(255,255,255,0.5)",
              borderRadius: 16,
              padding: "16px 24px",
              width: "100%",
              boxSizing: "border-box",
              color: "#fff",
              fontSize: 76,
              fontWeight: 800,
              lineHeight: 1.35,
              outline: "none",
              resize: "none",
              fontFamily: "inherit",
              minHeight: 140,
            }}
          />
        ) : (
          <div
            style={{
              color: "#fff",
              fontSize: 76,
              fontWeight: 800,
              lineHeight: 1.35,
              whiteSpace: "pre-line",
            }}
          >
            {slide.heading}
          </div>
        )}
      </div>
    </div>
  );
}
