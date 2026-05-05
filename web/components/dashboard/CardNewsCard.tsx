import Link from "next/link";
import { T, GRADIENT_PRESETS } from "@/lib/theme";
import { CardNews, CardSlide } from "@/types";
import { EditIcon } from "@/components/icons";
import { CoverThumbnail } from "@/components/shared/CoverThumbnail";
import type { DesignConfig } from "@/components/templates/types";

interface CardNewsCardProps {
  card: CardNews;
  index: number;
  coverSlide?: CardSlide;
  templateSlug: string;
  designConfig: DesignConfig;
}

const THUMB_W = 130;
const THUMB_H = Math.round(THUMB_W * (1350 / 1080)); // 163

function getGenLabel(card: CardNews): string {
  if (card.is_auto_gen) return "자동 생성";
  if (card.source_urls && card.source_urls.length > 0) return "주제 자동 선택";
  return "주제 직접 입력";
}

function formatGeneratedAt(dateStr: string): string {
  const date = new Date(dateStr);
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const hours = kst.getUTCHours();
  const minutes = String(kst.getUTCMinutes()).padStart(2, "0");
  const period = hours < 12 ? "오전" : "오후";
  const displayHour = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  return `${period} ${displayHour}:${minutes}`;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; color: string }
> = {
  generating: { label: "제작 중", bg: T.accentBg, color: T.accent },
  queued: { label: "대기 중", bg: "#F0F4FF", color: "#6B7280" },
  pending: { label: "완료", bg: T.greenBg, color: T.green },
  approved: { label: "완료", bg: T.greenBg, color: T.green },
  revision_requested: { label: "수정 요청", bg: T.redBg, color: T.red },
  failed: { label: "생성 실패", bg: T.redBg, color: T.red },
};

/** generating 상태 카드 전용 UI */
function GeneratingCard({ card, index }: CardNewsCardProps) {
  const preset = GRADIENT_PRESETS[index % GRADIENT_PRESETS.length];
  const gradient = `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`;
  const progress = card.generation_progress ?? 0;

  const getStageLabel = (p: number) => {
    if (p < 5) return "시작 중...";
    if (p < 20) return "리서치 중...";
    if (p < 40) return "콘텐츠 기획 중...";
    if (p < 60) return "정보 수집 중...";
    if (p < 75) return "글 작성 중...";
    if (p < 85) return "슬라이드 저장 중...";
    if (p < 100) return "이미지 생성 중...";
    return "거의 완료...";
  };

  return (
    <div
      style={{
        borderRadius: T.radiusL,
        overflow: "hidden",
        background: T.white,
        boxShadow: T.shadow,
        display: "flex",
      }}
    >
      {/* 그라디언트 썸네일 (애니메이션 효과) */}
      <div
        style={{
          width: THUMB_W,
          height: THUMB_H,
          background: gradient,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          flexShrink: 0,
        }}
      >
        {/* 펄스 애니메이션 원 */}
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              border: "3px solid rgba(255,255,255,0.8)",
              borderTopColor: "transparent",
              animation: "spin 0.9s linear infinite",
            }}
          />
        </div>
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
          @keyframes pulse { 0%,100% { opacity:1; transform:scale(1); } 50% { opacity:0.7; transform:scale(0.95); } }
        `}</style>
      </div>

      {/* 내용 */}
      <div
        style={{
          flex: 1,
          padding: "18px 22px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 8,
        }}
      >
        {/* 배지 + 시간 */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "3px 8px",
              borderRadius: 6,
              background: T.accentBg,
              color: T.accent,
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            제작 중
          </div>
          <span style={{ fontSize: 12, color: T.dimLight }}>{getGenLabel(card)}</span>
        </div>

        {/* 제목 */}
        <div
          style={{
            fontSize: 15,
            fontWeight: 700,
            color: T.text,
            lineHeight: 1.4,
          }}
        >
          {card.title}
        </div>

        {/* 진행률 바 */}
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 6,
            }}
          >
            <span style={{ fontSize: 12, color: T.sub, fontWeight: 500 }}>
              {getStageLabel(progress)}
            </span>
            <span
              style={{ fontSize: 12, color: T.accent, fontWeight: 700 }}
            >
              {progress}%
            </span>
          </div>
          {/* 트랙 */}
          <div
            style={{
              height: 6,
              borderRadius: 999,
              background: T.accentBg2,
              overflow: "hidden",
            }}
          >
            {/* 채워진 바 */}
            <div
              style={{
                height: "100%",
                width: `${progress}%`,
                borderRadius: 999,
                background: `linear-gradient(90deg, ${T.accent}, ${T.accentLight})`,
                transition: "width 0.8s ease",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** queued 상태 카드 전용 UI */
function QueuedCard({ card, index }: CardNewsCardProps) {
  const preset = GRADIENT_PRESETS[index % GRADIENT_PRESETS.length];
  const gradient = `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`;

  return (
    <div
      style={{
        borderRadius: T.radiusL,
        overflow: "hidden",
        background: T.white,
        boxShadow: T.shadow,
        display: "flex",
        opacity: 0.7,
      }}
    >
      {/* 그라디언트 썸네일 */}
      <div
        style={{
          width: THUMB_W,
          height: THUMB_H,
          background: gradient,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          flexShrink: 0,
          filter: "grayscale(0.3)",
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: "50%",
            background: "rgba(255,255,255,0.2)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              border: "3px solid rgba(255,255,255,0.5)",
            }}
          />
        </div>
      </div>

      {/* 내용 */}
      <div
        style={{
          flex: 1,
          padding: "18px 22px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 8,
        }}
      >
        {/* 배지 */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "3px 8px",
              borderRadius: 6,
              background: "#F0F4FF",
              color: "#6B7280",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            대기 중
          </div>
          <span style={{ fontSize: 12, color: T.dimLight }}>{getGenLabel(card)}</span>
        </div>

        {/* 제목 */}
        <div
          style={{
            fontSize: 15,
            fontWeight: 700,
            color: T.text,
            lineHeight: 1.4,
          }}
        >
          {card.title}
        </div>

        {/* 대기 안내 */}
        <div
          style={{
            fontSize: 12,
            color: "#6B7280",
            fontWeight: 500,
          }}
        >
          앞선 카드 생성 완료 후 시작됩니다
        </div>
      </div>
    </div>
  );
}

export function CardNewsCard({ card, index, coverSlide, templateSlug, designConfig }: CardNewsCardProps) {
  // generating 상태는 별도 UI 렌더링
  if (card.status === "generating") {
    return <GeneratingCard card={card} index={index} templateSlug={templateSlug} designConfig={designConfig} />;
  }
  // queued 상태는 대기 UI 렌더링
  if (card.status === "queued") {
    return <QueuedCard card={card} index={index} templateSlug={templateSlug} designConfig={designConfig} />;
  }

  const preset = GRADIENT_PRESETS[index % GRADIENT_PRESETS.length];
  const fallbackGradient = `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`;
  const generatedTimeStr = card.generated_at ? formatGeneratedAt(card.generated_at) : "";
  const status = STATUS_CONFIG[card.status] ?? STATUS_CONFIG.pending;

  return (
    <div
      style={{
        borderRadius: T.radiusL,
        overflow: "hidden",
        background: T.white,
        boxShadow: T.shadow,
        display: "flex",
      }}
    >
      {/* 썸네일 */}
      {card.status === "failed" ? (
        <div
          style={{
            width: THUMB_W,
            height: THUMB_H,
            background: "#F0F0F0",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 28, color: T.dimLight }}>!</span>
        </div>
      ) : coverSlide ? (
        <Link
          href={`/card/${card.id}`}
          style={{ display: "block", flexShrink: 0, textDecoration: "none" }}
        >
          <CoverThumbnail
            slide={coverSlide}
            templateSlug={templateSlug}
            designConfig={designConfig}
            width={130}
          />
        </Link>
      ) : (
        <Link
          href={`/card/${card.id}`}
          style={{ display: "block", flexShrink: 0, textDecoration: "none" }}
        >
          <div
            style={{
              width: THUMB_W,
              height: THUMB_H,
              background: fallbackGradient,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              style={{
                fontSize: 32,
                fontWeight: 800,
                color: "rgba(255,255,255,0.3)",
              }}
            >
              {index + 1}
            </span>
          </div>
        </Link>
      )}

      {/* 내용 */}
      <div
        style={{
          flex: 1,
          padding: "18px 22px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 8,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "3px 8px",
              borderRadius: 6,
              background: status.bg,
              color: status.color,
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {status.label}
          </div>
          <span style={{ fontSize: 12, color: T.dimLight }}>
            {`${generatedTimeStr} ${getGenLabel(card)}`}
          </span>
        </div>

        {card.status === "failed" ? (
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: T.text,
              lineHeight: 1.4,
              marginBottom: 10,
            }}
          >
            {card.title}
          </div>
        ) : (
          <Link
            href={`/card/${card.id}`}
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: T.text,
              lineHeight: 1.4,
              marginBottom: 10,
              textDecoration: "none",
              display: "block",
            }}
          >
            {card.title}
          </Link>
        )}

        {card.status === "failed" && card.error_message ? (
          <div
            style={{
              fontSize: 12,
              color: T.red,
              lineHeight: 1.5,
              padding: "6px 10px",
              borderRadius: 6,
              background: T.redBg,
            }}
          >
            {card.error_message.split(" | raw:")[0]}
          </div>
        ) : card.status !== "failed" ? (
          <span style={{ fontSize: 12, color: T.dimLight }}>
            {card.slide_count}장
          </span>
        ) : null}
      </div>

      {/* 액션 버튼 */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 6,
          padding: "18px 16px",
          justifyContent: "center",
          borderLeft: `1px solid ${T.borderLight}`,
        }}
      >
        {card.status !== "failed" && (
          <Link
            href={`/card/${card.id}`}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "7px 14px",
              borderRadius: 8,
              border: `1px solid ${T.border}`,
              background: T.white,
              color: T.sub,
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
              whiteSpace: "nowrap",
            }}
          >
            <EditIcon /> 편집
          </Link>
        )}
      </div>
    </div>
  );
}
