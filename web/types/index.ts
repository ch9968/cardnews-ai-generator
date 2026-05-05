export type CardNewsStatus =
  | "generating"
  | "queued"
  | "pending"
  | "approved"
  | "revision_requested"
  | "published"
  | "failed";

export interface CardNews {
  id: string;
  user_id: string;
  title: string;
  topic: string | null;
  status: CardNewsStatus;
  generation_progress: number;
  publish_time: string | null;
  slide_count: number;
  is_auto_gen: boolean;
  error_message: string | null;
  revision_note: string | null;
  generated_at: string;
  approved_at: string | null;
  published_at: string | null;
  created_at: string;
  source_urls: string[] | null;
  updated_at: string;
}

export interface CardSlide {
  id: string;
  card_news_id: string;
  user_id: string;
  slide_index: number;
  heading: string;
  body: string | null;
  gradient_from: string;
  gradient_to: string;
  gradient_angle: number;
  text_color: string;
  font_size_heading: number;
  font_size_body: number;
  image_url: string | null;
  image_prompt: string | null;
  slide_type: "cover" | "content" | "last";
  category_tag: string | null;
  created_at: string;
  updated_at: string;
}

export interface CardNewsWithSlides extends CardNews {
  slides: CardSlide[];
}

export interface ApiKeyDisplay {
  id: string;
  provider: "anthropic" | "google";
  key_hint: string;
  total_cost_usd: number;
  created_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  daily_count: number;
  publish_slots: string[];
  template_id: string | null;
  auto_gen_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface DailyUsage {
  date: string;
  cost_usd: number;
  provider: string;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
}

export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string };
