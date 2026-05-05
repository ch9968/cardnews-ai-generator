import type { CardNews } from "@/types";
import { T } from "@/lib/theme";
import { DayGroup } from "./DayGroup";
import type { DesignConfig } from "@/components/templates/types";

interface MonthSectionProps {
  year: number;
  month: number;
  dayGroups: { date: Date; cards: CardNews[] }[];
  colorOffset: number;
  templateSlug: string;
  designConfig: DesignConfig;
}

export function MonthSection({
  year,
  month,
  dayGroups,
  colorOffset,
  templateSlug,
  designConfig,
}: MonthSectionProps) {
  let runningOffset = colorOffset;

  return (
    <div style={{ marginBottom: 32 }}>
      <div
        style={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          padding: "10px 14px",
          marginBottom: 16,
          borderRadius: 10,
          background: T.accentBg,
          fontSize: 15,
          fontWeight: 700,
          color: T.accent,
          letterSpacing: "-0.01em",
        }}
      >
        {month}월 {year}
      </div>
      {dayGroups.map((group) => {
        const currentOffset = runningOffset;
        runningOffset += group.cards.length;
        return (
          <DayGroup
            key={group.date.toISOString()}
            date={group.date}
            cards={group.cards}
            colorOffset={currentOffset}
            templateSlug={templateSlug}
            designConfig={designConfig}
          />
        );
      })}
    </div>
  );
}
