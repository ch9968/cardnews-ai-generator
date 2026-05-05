import type { DesignConfig } from "@/components/templates/types";

export const T = {
  bg: "#F4F5F7",
  white: "#FFFFFF",
  border: "#E8E8ED",
  borderLight: "#F0F0F5",
  accent: "#3182F6",
  accentLight: "#5B9BF8",
  accentBg: "#EBF4FF",
  accentBg2: "#D6E8FF",
  green: "#00C471",
  greenBg: "#E8FAF0",
  amber: "#FF9F00",
  amberBg: "#FFF5E0",
  red: "#F04452",
  redBg: "#FFF0F1",
  text: "#191F28",
  sub: "#4E5968",
  dim: "#8B95A1",
  dimLight: "#B0B8C1",
  shadow: "0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.02)",
  shadowM: "0 2px 8px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)",
  shadowL: "0 4px 16px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04)",
  radius: 12,
  radiusL: 16,
} as const;

export const GRADIENT_PRESETS = [
  { name: "블루", from: "#3182F6", to: "#6366F1", angle: 135 },
  { name: "그린", from: "#00C471", to: "#06B6D4", angle: 135 },
  { name: "퍼플", from: "#6366F1", to: "#EC4899", angle: 135 },
  { name: "웜", from: "#FF9F00", to: "#F04452", angle: 135 },
  { name: "다크블루", from: "#3182F6", to: "#06B6D4", angle: 135 },
  { name: "핑크", from: "#EC4899", to: "#FF9F00", angle: 135 },
] as const;

export const DEFAULT_DESIGN_CONFIG: DesignConfig = {
  accent_color: "#3182F6",
  category_tag_color: "#FF2D78",
  gradient_presets: [
    { name: "블루", from: "#3182F6", to: "#6366F1", angle: 135 },
    { name: "퍼플", from: "#7C3AED", to: "#EC4899", angle: 135 },
    { name: "그린", from: "#059669", to: "#3182F6", angle: 135 },
    { name: "오렌지", from: "#F59E0B", to: "#EF4444", angle: 135 },
  ],
  cover: { text_color: "#FFFFFF", font_size_heading: 32 },
  content: { text_color: "#1A1A1A", font_size_heading: 24, font_size_body: 16 },
  font_family: "Pretendard",
  logo_url: null,
};
