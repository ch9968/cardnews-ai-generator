"use client";

import { useState } from "react";
import type { CardNews, CardSlide } from "@/types";
import { DayGroup } from "@/components/history/DayGroup";
import { T } from "@/lib/theme";
import type { DesignConfig } from "@/components/templates/types";

interface HistoryContentProps {
  initialCards: CardNews[];
  coverSlideMap?: Record<string, CardSlide>;
  templateSlug: string;
  designConfig: DesignConfig;
}

function toKST(date: Date): Date {
  return new Date(date.getTime() + 9 * 60 * 60 * 1000);
}

function groupByDay(cards: CardNews[]) {
  const days: { date: Date; cards: CardNews[] }[] = [];

  for (const card of cards) {
    const kst = toKST(new Date(card.generated_at));
    const year = kst.getUTCFullYear();
    const month = kst.getUTCMonth() + 1;
    const day = kst.getUTCDate();

    let dayEntry = days.find(
      (g) =>
        g.date.getUTCFullYear() === year &&
        g.date.getUTCMonth() + 1 === month &&
        g.date.getUTCDate() === day
    );
    if (!dayEntry) {
      dayEntry = { date: new Date(Date.UTC(year, month - 1, day)), cards: [] };
      days.push(dayEntry);
    }
    dayEntry.cards.push(card);
  }

  return days;
}

export function HistoryContent({ initialCards, coverSlideMap, templateSlug, designConfig }: HistoryContentProps) {
  const [cards, setCards] = useState(initialCards);

  const handleDeleted = (cardId: string) => {
    setCards((prev) => prev.filter((c) => c.id !== cardId));
  };

  if (cards.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: "64px 0" }}>
        <div style={{ fontSize: 40, marginBottom: 16 }}>📋</div>
        <p style={{ fontSize: 16, fontWeight: 600, color: T.sub, margin: "0 0 8px" }}>
          이 달에는 생성된 카드뉴스가 없습니다
        </p>
        <p style={{ fontSize: 14, color: T.dimLight, margin: 0 }}>
          대시보드에서 카드뉴스를 만들어보세요
        </p>
      </div>
    );
  }

  const dayGroups = groupByDay(cards);
  let colorOffset = 0;

  return (
    <div>
      {dayGroups.map((group) => {
        const currentOffset = colorOffset;
        colorOffset += group.cards.length;
        return (
          <DayGroup
            key={group.date.toISOString()}
            date={group.date}
            cards={group.cards}
            colorOffset={currentOffset}
            onDeleted={handleDeleted}
            coverSlideMap={coverSlideMap}
            templateSlug={templateSlug}
            designConfig={designConfig}
          />
        );
      })}
    </div>
  );
}
