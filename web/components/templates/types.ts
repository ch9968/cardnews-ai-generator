import type { CardSlide } from "@/types";

export interface DesignConfig {
  accent_color: string;
  category_tag_color: string;
  gradient_presets: { name: string; from: string; to: string; angle: number }[];
  cover: { text_color: string; font_size_heading: number };
  content: { text_color: string; font_size_heading: number; font_size_body: number };
  font_family: string;
  logo_url: string | null;
}

export interface SlideProps {
  slide: CardSlide;
  editing: boolean;
  onUpdate: (field: keyof CardSlide, value: unknown) => void;
  totalSlides: number;
  slideIndex: number;
  designConfig: DesignConfig;
}
