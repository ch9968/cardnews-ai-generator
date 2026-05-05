"use client";

import type { CardSlide } from "@/types";
import type { DesignConfig } from "@/components/templates/types";
import { getTemplate } from "@/components/templates/registry";

interface CoverThumbnailProps {
  slide: CardSlide;
  templateSlug: string;
  designConfig: DesignConfig;
  width: number; // thumbnail display width in px
}

export function CoverThumbnail({ slide, templateSlug, designConfig, width }: CoverThumbnailProps) {
  const { CoverSlide } = getTemplate(templateSlug);
  const FULL_W = 1080;
  const FULL_H = 1350;
  const scale = width / FULL_W;
  const height = width * (FULL_H / FULL_W);

  return (
    <div
      style={{
        width,
        height,
        overflow: "hidden",
        flexShrink: 0,
        position: "relative",
        borderRadius: 4,
      }}
    >
      <div
        style={{
          width: FULL_W,
          height: FULL_H,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          pointerEvents: "none",
        }}
      >
        <CoverSlide
          slide={slide}
          editing={false}
          onUpdate={() => {}}
          totalSlides={1}
          slideIndex={0}
          designConfig={designConfig}
        />
      </div>
    </div>
  );
}
