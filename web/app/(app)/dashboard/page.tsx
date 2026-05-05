import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { T, DEFAULT_DESIGN_CONFIG } from "@/lib/theme";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { CardNewsList } from "@/components/dashboard/CardNewsList";
import { DashboardPoller } from "@/components/dashboard/DashboardPoller";
import { CardNews, CardSlide } from "@/types";
import { fetchTemplateConfig } from "@/lib/actions/settings";
import type { DesignConfig } from "@/components/templates/types";

function getKoreanDateString(): string {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const year = kst.getUTCFullYear();
  const month = kst.getUTCMonth() + 1;
  const day = kst.getUTCDate();
  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
  const weekday = weekdays[kst.getUTCDay()];
  return `${year}년 ${month}월 ${day}일 ${weekday}요일`;
}

export default async function DashboardPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // 오늘 날짜 범위 (KST 기준)
  const now = new Date();
  const kstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const kstYear = kstNow.getUTCFullYear();
  const kstMonth = kstNow.getUTCMonth();
  const kstDate = kstNow.getUTCDate();
  // KST 자정을 UTC로 변환 (KST 00:00 = UTC 전날 15:00)
  const startOfDay = new Date(Date.UTC(kstYear, kstMonth, kstDate) - 9 * 60 * 60 * 1000).toISOString();
  const endOfDay = new Date(Date.UTC(kstYear, kstMonth, kstDate + 1) - 9 * 60 * 60 * 1000).toISOString();

  const { data: cards } = await supabase
    .from("card_news")
    .select("*")
    .eq("user_id", user.id)
    .gte("generated_at", startOfDay)
    .lt("generated_at", endOfDay)
    .in("status", ["generating", "queued", "pending", "approved", "revision_requested", "failed"])
    .order("generated_at", { ascending: false });

  const [settingsResult, coverSlidesResult, template] = await Promise.all([
    supabase
      .from("settings")
      .select("auto_gen_enabled")
      .eq("user_id", user.id)
      .single(),
    cards && cards.length > 0
      ? supabase
          .from("card_slides")
          .select("*")
          .in(
            "card_news_id",
            cards.map((c) => c.id)
          )
          .eq("slide_index", 0)
      : Promise.resolve({ data: [] }),
    fetchTemplateConfig(),
  ]);

  const settings = settingsResult.data;
  const coverSlides = (coverSlidesResult.data as CardSlide[]) ?? [];

  const templateSlug = template?.slug ?? "default";
  const designConfig: DesignConfig =
    template?.design_config != null && typeof template.design_config === "object" && !Array.isArray(template.design_config)
      ? (template.design_config as unknown as DesignConfig)
      : DEFAULT_DESIGN_CONFIG;

  const coverSlideMap = new Map<string, CardSlide>(
    coverSlides.map((s) => [s.card_news_id, s])
  );

  const cardList = (cards as CardNews[]) ?? [];
  const hasGenerating = cardList.some((c) => c.status === "generating" || c.status === "queued");

  return (
    <div
      style={{
        flex: 1,
        padding: "36px 44px",
        overflowY: "auto",
        background: T.bg,
        minHeight: "100vh",
      }}
    >
      {/* generating 카드가 있으면 3초마다 자동 갱신 */}
      <DashboardPoller hasGenerating={hasGenerating} />

      <div style={{ maxWidth: 800, margin: "0 auto" }}>
        <DashboardHeader
          dateStr={getKoreanDateString()}
        />
        <CardNewsList cards={cardList} coverSlideMap={coverSlideMap} templateSlug={templateSlug} designConfig={designConfig} />
      </div>
    </div>
  );
}
