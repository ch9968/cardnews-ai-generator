"use client";

import { T } from "@/lib/theme";
import type { SlideProps } from "@/components/templates/types";

export function LastSlide({
  slide,
  editing,
  onUpdate,
  designConfig,
}: SlideProps) {
  const accent = designConfig.accent_color || "#7056F6";

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        background: accent,
        fontFamily: designConfig.font_family || "'Pretendard', sans-serif",
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      {/* 핵심 메시지 — top:100, left:100, w:880, 세로 중앙 정렬 */}
      <div
        style={{
          position: "absolute",
          top: 100,
          left: 100,
          width: 880,
          minHeight: 299,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        {editing ? (
          <textarea
            value={slide.heading}
            onChange={(e) => onUpdate("heading", e.target.value)}
            style={{
              background: "rgba(255,255,255,0.15)",
              border: `1px dashed ${T.border}`,
              borderRadius: 16,
              padding: "24px",
              width: "100%",
              boxSizing: "border-box",
              color: "#fff",
              fontSize: 90,
              fontWeight: 700,
              lineHeight: "150px",
              outline: "none",
              resize: "none",
              fontFamily: "inherit",
              minHeight: 200,
            }}
          />
        ) : (
          <div
            style={{
              color: "#fff",
              fontSize: 90,
              fontWeight: 700,
              lineHeight: "150px",
              whiteSpace: "pre-wrap",
              wordBreak: "keep-all",
            }}
          >
            {slide.heading}
          </div>
        )}
      </div>

      {/* 하단 컨테이너: CTA BOX + 푸터 — bottom:88, left:100, right:100, gap:74 */}
      <div
        style={{
          position: "absolute",
          bottom: 88,
          left: 100,
          right: 100,
          display: "flex",
          flexDirection: "column",
          gap: 74,
        }}
      >
        {/* 프로스티드 글래스 CTA 박스 — h:289 — 브랜드 고정 문구, 편집 불가 */}
        <div
          style={{
            position: "relative",
            height: 289,
            background: "rgba(255,255,255,0.1)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 16,
            backdropFilter: "blur(2px)",
            display: "flex",
            alignItems: "center",
          }}
        >
          {/* 북마크 아이콘 원: left=41, 세로 중앙, size=120 */}
          <div
            style={{
              marginLeft: 41,
              flexShrink: 0,
              width: 120,
              height: 120,
              borderRadius: "50%",
              background: "#fff",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="52" height="50" viewBox="0 0 24 24" fill="none">
              <path
                d="M6 4h12a1 1 0 0 1 1 1v15l-7-3-7 3V5a1 1 0 0 1 1-1z"
                stroke={accent}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* CTA 텍스트: AI 생성 또는 기본 문구 */}
          {editing ? (
            <textarea
              value={slide.body ?? ""}
              onChange={(e) => onUpdate("body", e.target.value)}
              placeholder="CTA 문구를 입력하세요"
              style={{
                marginLeft: 30,
                marginRight: 24,
                flex: 1,
                background: "rgba(255,255,255,0.15)",
                border: `1px dashed ${T.border}`,
                borderRadius: 12,
                padding: "12px 16px",
                color: "#fff",
                fontSize: 42,
                fontWeight: 500,
                lineHeight: "60px",
                wordBreak: "keep-all",
                outline: "none",
                resize: "none",
                fontFamily: "inherit",
                boxSizing: "border-box",
              }}
            />
          ) : (
            <div
              style={{
                marginLeft: 30,
                marginRight: 24,
                color: "#fff",
                fontSize: 42,
                fontWeight: 500,
                lineHeight: "60px",
                wordBreak: "keep-all",
                overflow: "hidden",
                display: "-webkit-box",
                WebkitLineClamp: 4,
                WebkitBoxOrient: "vertical",
              }}
            >
              {slide.body || "이 정보가 도움이 되셨다면 공유해 주세요!"}
            </div>
          )}
        </div>

        {/* 푸터 — border-top, h:139 */}
        <div
          style={{
            height: 139,
            position: "relative",
            borderTop: "1px solid rgba(255,255,255,0.2)",
          }}
        >
          {/* 소셜 아이콘: top=56, 세 아이콘 동일 크기/간격 */}
          <div
            style={{
              position: "absolute",
              top: 56,
              left: 0,
              display: "flex",
              gap: 28,
              alignItems: "flex-start",
              opacity: 0.8,
            }}
          >
            {(
              [
                {
                  label: "좋아요",
                  icon: (
                    <svg width="60" height="60" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 21C12 21 3 15.5 3 9.5C3 7 5 5 7.5 5C9 5 10.5 5.75 12 7.25C13.5 5.75 15 5 16.5 5C19 5 21 7 21 9.5C21 15.5 12 21 12 21Z"
                        stroke="white"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ),
                },
                {
                  label: "댓글",
                  icon: (
                    <svg width="60" height="60" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
                        stroke="white"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ),
                },
                {
                  label: "공유",
                  icon: (
                    <svg width="60" height="60" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"
                        stroke="white"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ),
                },
              ] as { label: string; icon: React.ReactNode }[]
            ).map(({ label, icon }) => (
              <div
                key={label}
                style={{
                  width: 90,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                {icon}
                <span style={{ color: "#fff", fontSize: 28, fontWeight: 500 }}>
                  {label}
                </span>
              </div>
            ))}
          </div>

          {/* The Grant AI 로고: bottom=17, left=556 */}
          <div
            style={{
              position: "absolute",
              bottom: 17,
              left: 556,
              display: "flex",
              alignItems: "baseline",
            }}
          >
            <span
              style={{
                color: "#fff",
                fontSize: 54,
                fontWeight: 800,
                letterSpacing: -0.45,
                marginRight: 14,
              }}
            >
              The
            </span>
            <span
              style={{
                color: "#cec5ff",
                fontSize: 54,
                fontWeight: 800,
                letterSpacing: -0.45,
              }}
            >
              Grant AI
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
