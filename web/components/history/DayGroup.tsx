import type { CardNews, CardSlide } from "@/types";
import { T } from "@/lib/theme";
import { HistoryCard } from "@/components/history/HistoryCard";
import type { DesignConfig } from "@/components/templates/types";

const DAY_NAMES = ["일", "월", "화", "수", "목", "금", "토"];

interface DayGroupProps {
  date: Date;
  cards: CardNews[];
  colorOffset: number;
  onDeleted?: (cardId: string) => void;
  coverSlideMap?: Record<string, CardSlide>;
  templateSlug: string;
  designConfig: DesignConfig;
}

export function DayGroup({ date, cards, colorOffset, onDeleted, coverSlideMap, templateSlug, designConfig }: DayGroupProps) {
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const dayName = DAY_NAMES[date.getUTCDay()];

  return (
    <div style={{ marginBottom: 20 }}>
      <div
        style={{
          fontSize: 13,
          fontWeight: 600,
          color: T.sub,
          marginBottom: 10,
          paddingLeft: 2,
        }}
      >
        {month}월 {day}일 ({dayName})
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {cards.map((card, idx) => (
          <HistoryCard
            key={card.id}
            card={card}
            colorIndex={colorOffset + idx}
            onDeleted={onDeleted}
            coverSlide={coverSlideMap?.[card.id]}
            templateSlug={templateSlug}
            designConfig={designConfig}
          />
        ))}
      </div>
    </div>
  );
}
