"use client";

import { useState } from "react";
import Link from "next/link";
import { T, GRADIENT_PRESETS } from "@/lib/theme";
import { TrashIcon } from "@/components/icons";
import { DeleteCardDialog } from "@/components/card/DeleteCardDialog";
import { CoverThumbnail } from "@/components/shared/CoverThumbnail";
import type { CardNews, CardNewsStatus, CardSlide } from "@/types";
import type { DesignConfig } from "@/components/templates/types";

function StatusBadge({ status }: { status: CardNewsStatus }) {
  const configs: Record<string, { label: string; color: string; bg: string }> = {
    generating: { label: "제작 중", color: T.accent, bg: T.accentBg },
    pending: { label: "완료", color: T.green, bg: T.greenBg },
    approved: { label: "완료", color: T.green, bg: T.greenBg },
    revision_requested: { label: "수정 요청", color: T.red, bg: T.redBg },
    failed: { label: "생성 실패", color: T.red, bg: T.redBg },
  };
  const c = configs[status] ?? configs.pending;
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "3px 10px",
        borderRadius: 20,
        background: c.bg,
        color: c.color,
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      {c.label}
    </div>
  );
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const hours = kst.getUTCHours();
  const minutes = kst.getUTCMinutes();
  const period = hours < 12 ? "오전" : "오후";
  const displayHour = hours === 0 ? 12 : hours > 12 ? hours - 12 : hours;
  return `${period} ${displayHour}:${String(minutes).padStart(2, "0")}`;
}

interface HistoryCardProps {
  card: CardNews;
  colorIndex: number;
  onDeleted?: (cardId: string) => void;
  coverSlide?: CardSlide;
  templateSlug: string;
  designConfig: DesignConfig;
}

export function HistoryCard({ card, colorIndex, onDeleted, coverSlide, templateSlug, designConfig }: HistoryCardProps) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const preset = GRADIENT_PRESETS[colorIndex % GRADIENT_PRESETS.length];
  const gradient = `linear-gradient(${preset.angle}deg, ${preset.from}, ${preset.to})`;

  return (
    <>
      <Link href={`/card/${card.id}`} style={{ textDecoration: "none" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "14px 18px",
            borderRadius: T.radius,
            background: T.white,
            boxShadow: T.shadow,
            cursor: "pointer",
            transition: "box-shadow 0.15s",
          }}
        >
          {coverSlide ? (
            <CoverThumbnail
              slide={coverSlide}
              templateSlug={templateSlug}
              designConfig={designConfig}
              width={48}
            />
          ) : (
            <div
              style={{
                width: 48,
                height: 60,
                borderRadius: 4,
                background: gradient,
                flexShrink: 0,
              }}
            />
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: T.text,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {card.title}
            </div>
            <div style={{ fontSize: 12, color: T.dim, marginTop: 3 }}>
              {formatTime(card.generated_at)}{" "}
              {card.is_auto_gen ? "자동생성" : (card.source_urls && card.source_urls.length > 0 ? "주제 자동 선택" : "주제 직접 입력")} · {card.slide_count}장
            </div>
          </div>
          <StatusBadge status={card.status} />

          {onDeleted && card.status !== "generating" && (
            <div
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setDeleteOpen(true);
              }}
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: T.dimLight,
                cursor: "pointer",
                flexShrink: 0,
                marginLeft: 4,
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLDivElement).style.color = T.red;
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLDivElement).style.color = T.dimLight;
              }}
            >
              <TrashIcon />
            </div>
          )}
        </div>
      </Link>

      {deleteOpen && (
        <DeleteCardDialog
          cardId={card.id}
          cardTitle={card.title}
          open={deleteOpen}
          onClose={() => setDeleteOpen(false)}
          onDeleted={() => onDeleted?.(card.id)}
        />
      )}
    </>
  );
}
