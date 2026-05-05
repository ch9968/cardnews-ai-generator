import { CardNews, CardSlide } from "@/types";
import { CardNewsCard } from "./CardNewsCard";
import { T } from "@/lib/theme";
import type { DesignConfig } from "@/components/templates/types";

interface CardNewsListProps {
  cards: CardNews[];
  coverSlideMap?: Map<string, CardSlide>;
  templateSlug: string;
  designConfig: DesignConfig;
}

export function CardNewsList({ cards, coverSlideMap, templateSlug, designConfig }: CardNewsListProps) {
  if (cards.length === 0) {
    return (
      <div
        style={{
          textAlign: "center",
          padding: "64px 0",
          color: T.dim,
        }}
      >
        <div style={{ fontSize: 40, marginBottom: 16 }}>📋</div>
        <p
          style={{
            fontSize: 16,
            fontWeight: 600,
            color: T.sub,
            margin: "0 0 8px",
          }}
        >
          오늘 생성된 카드뉴스가 없습니다
        </p>
        <p style={{ fontSize: 14, color: T.dimLight, margin: 0 }}>
          &ldquo;직접 만들기&rdquo; 버튼으로 카드뉴스를 만들어보세요
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {cards.map((card, index) => (
        <CardNewsCard
          key={card.id}
          card={card}
          index={index}
          coverSlide={coverSlideMap?.get(card.id)}
          templateSlug={templateSlug}
          designConfig={designConfig}
        />
      ))}
    </div>
  );
}
