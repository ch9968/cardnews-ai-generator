"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { XIcon, ClockIcon, SparkleIcon } from "@/components/icons";
import { T } from "@/lib/theme";
import { startGeneration } from "@/lib/actions/card-news";
import { callFastAPI } from "@/lib/api-client";

interface GenerateModalProps {
  onClose: () => void;
}

export function GenerateModal({ onClose }: GenerateModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleGenerate() {
    if (isPending) return;
    setError(null);
    startTransition(async () => {
      // Phase 1: DB에 'generating' 상태 레코드 즉시 생성 (주제는 비워둠)
      const result = await startGeneration();
      if (!result.success) {
        setError(result.error ?? "알 수 없는 오류가 발생했습니다.");
        return;
      }

      const cardId = result.data!;

      // Phase 2: 모달 즉시 닫기
      onClose();

      // Phase 3: 백그라운드 생성 API 호출 (fire-and-forget, 주제 자동 선정 포함)
      callFastAPI("/generate-card", { card_id: cardId }).catch(() => {
        // 에러는 DB status='failed'로 기록됨 — 대시보드 폴링으로 감지
      });

      // 대시보드 갱신하여 'generating' 카드 즉시 표시
      router.refresh();
    });
  }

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

        {/* 설명 */}
        <p
          style={{
            fontSize: 14,
            color: T.sub,
            lineHeight: 1.7,
            marginBottom: 16,
          }}
        >
          최신 뉴스를 분석해 AI가 적합한 주제를 선정하고 카드뉴스를 생성합니다.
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
            onClick={handleGenerate}
            disabled={isPending}
            style={{
              padding: "9px 18px",
              borderRadius: 10,
              border: "none",
              background: isPending ? T.dimLight : T.accent,
              color: T.white,
              fontSize: 14,
              fontWeight: 600,
              cursor: isPending ? "not-allowed" : "pointer",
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
