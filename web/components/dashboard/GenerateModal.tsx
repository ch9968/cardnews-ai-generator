"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { XIcon, ClockIcon, SparkleIcon } from "@/components/icons";
import { T } from "@/lib/theme";
import { startCardGeneration, startAutoTopicGeneration } from "@/lib/actions/card-news";
import { callFastAPI } from "@/lib/api-client";

type Mode = "auto" | "manual";

interface GenerateModalProps {
  onClose: () => void;
}

export function GenerateModal({ onClose }: GenerateModalProps) {
  const [mode, setMode] = useState<Mode>("auto");
  const [topic, setTopic] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleGenerate() {
    if (!topic.trim() || isPending) return;
    setError(null);
    startTransition(async () => {
      // Phase 1: DB에 'generating' 상태 레코드 즉시 생성
      const result = await startCardGeneration(topic.trim());
      if (!result.success) {
        setError(result.error ?? "알 수 없는 오류가 발생했습니다.");
        return;
      }

      const cardId = result.data!;

      // Phase 2: 모달 즉시 닫기
      onClose();

      // Phase 3: 백그라운드 생성 API 호출 (fire-and-forget, await 하지 않음)
      callFastAPI("/generate-card", { card_id: cardId }).catch(() => {
        // 에러는 DB status='failed'로 기록됨 — 대시보드 폴링으로 감지
      });

      // 대시보드 갱신하여 'generating' 카드 즉시 표시
      router.refresh();
    });
  }

  function handleAutoGenerate() {
    if (isPending) return;
    setError(null);
    startTransition(async () => {
      const result = await startAutoTopicGeneration();
      if (!result.success) {
        setError(result.error ?? "알 수 없는 오류가 발생했습니다.");
        return;
      }

      const cardId = result.data!;

      // 모달 즉시 닫기
      onClose();

      // 백그라운드 생성 API 호출 (fire-and-forget, auto_topic으로 주제 자동 선정 포함)
      callFastAPI("/generate-card", { card_id: cardId, auto_topic: true }).catch(() => {
        // 에러는 DB status='failed'로 기록됨 — 대시보드 폴링으로 감지
      });

      // 대시보드 갱신
      router.refresh();
    });
  }

  const isGenerateDisabled = isPending || (mode === "manual" && !topic.trim());

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.25)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) onClose();
      }}
    >
      <div
        style={{
          width: 480,
          borderRadius: 20,
          background: T.white,
          padding: "32px",
          boxShadow: T.shadowL,
        }}
      >
        {/* 헤더 */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 24,
          }}
        >
          <h2
            style={{ fontSize: 20, fontWeight: 800, color: T.text, margin: 0 }}
          >
            카드뉴스 만들기
          </h2>
          <div
            onClick={() => {
              if (!isPending) onClose();
            }}
            style={{
              cursor: isPending ? "not-allowed" : "pointer",
              color: T.dimLight,
              padding: 4,
            }}
          >
            <XIcon />
          </div>
        </div>

        {/* 모드 탭 */}
        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 24,
          }}
        >
          {(
            [
              { value: "auto", label: "주제 자동 선택" },
              { value: "manual", label: "주제 직접 입력" },
            ] as { value: Mode; label: string }[]
          ).map(({ value, label }) => {
            const isActive = mode === value;
            return (
              <button
                key={value}
                onClick={() => {
                  if (!isPending) {
                    setMode(value);
                    setError(null);
                  }
                }}
                disabled={isPending}
                style={{
                  flex: 1,
                  padding: "9px 0",
                  borderRadius: 10,
                  border: isActive ? "none" : `1px solid ${T.border}`,
                  background: isActive ? T.accent : T.bg,
                  color: isActive ? T.white : T.sub,
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: isPending ? "not-allowed" : "pointer",
                  transition: "background 0.15s, color 0.15s",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* 자동 모드 콘텐츠 */}
        {mode === "auto" && (
          <>
            {/* 설명 */}
            <p
              style={{
                fontSize: 14,
                color: T.sub,
                lineHeight: 1.7,
                marginBottom: 16,
              }}
            >
              최신 뉴스를 분석해 AI가 적합한 주제를 선정하고 카드뉴스를
              생성합니다.
            </p>

            {/* API 크레딧 경고 */}
            <div
              style={{
                padding: "12px 16px",
                borderRadius: 10,
                background: T.amberBg,
                marginBottom: 16,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span style={{ fontSize: 15 }}>⚠️</span>
              <span style={{ fontSize: 13, color: T.amber, fontWeight: 500 }}>
                AI API 크레딧이 소모됩니다
              </span>
            </div>
          </>
        )}

        {/* 수동 모드 콘텐츠 */}
        {mode === "manual" && (
          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: T.sub,
                marginBottom: 8,
                display: "block",
              }}
            >
              주제를 입력해주세요
            </label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="예: 2026년 스타트업 펀딩 트렌드 분석"
              disabled={isPending}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey))
                  handleGenerate();
              }}
              style={{
                width: "100%",
                height: 100,
                padding: "14px 16px",
                borderRadius: 12,
                background: T.bg,
                border: `1px solid ${T.border}`,
                color: T.text,
                fontSize: 14,
                resize: "none",
                outline: "none",
                lineHeight: 1.6,
                boxSizing: "border-box",
                fontFamily: "Pretendard, -apple-system, sans-serif",
                opacity: isPending ? 0.6 : 1,
              }}
            />
          </div>
        )}

        {/* 공통 안내 박스 */}
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 10,
            background: T.bg,
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <ClockIcon />
          <span style={{ fontSize: 13, color: T.sub }}>
            생성을 시작하면 창이 닫히고 대시보드에서 진행 현황을 확인할 수
            있습니다
          </span>
        </div>

        {/* 에러 표시 */}
        {error && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: 10,
              background: T.redBg,
              marginBottom: 20,
              fontSize: 13,
              color: T.red,
              fontWeight: 500,
              lineHeight: 1.5,
            }}
          >
            {error}
          </div>
        )}

        {/* 버튼 */}
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button
            onClick={onClose}
            disabled={isPending}
            style={{
              padding: "9px 18px",
              borderRadius: 10,
              border: `1px solid ${T.border}`,
              background: T.white,
              color: T.sub,
              fontSize: 14,
              fontWeight: 600,
              cursor: isPending ? "not-allowed" : "pointer",
            }}
          >
            취소
          </button>
          <button
            onClick={mode === "auto" ? handleAutoGenerate : handleGenerate}
            disabled={isGenerateDisabled}
            style={{
              padding: "9px 18px",
              borderRadius: 10,
              border: "none",
              background: isGenerateDisabled ? T.dimLight : T.accent,
              color: T.white,
              fontSize: 14,
              fontWeight: 600,
              cursor: isGenerateDisabled ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <SparkleIcon /> {isPending ? "시작 중..." : "생성하기"}
          </button>
        </div>
      </div>
    </div>
  );
}
