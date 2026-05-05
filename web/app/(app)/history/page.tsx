import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { T, DEFAULT_DESIGN_CONFIG } from "@/lib/theme";
import { MonthTabBar } from "@/components/history/MonthTabBar";
import { HistoryContent } from "@/components/history/HistoryContent";
import { fetchTemplateConfig } from "@/lib/actions/settings";
import type { CardNews, CardSlide } from "@/types";
import type { DesignConfig } from "@/components/templates/types";

function computeMonthsWithCounts(dates: { generated_at: string }[]) {
  const monthMap = new Map<string, { year: number; month: number; count: number }>();

  for (const { generated_at } of dates) {
    const d = new Date(generated_at);
    const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
    const year = kst.getUTCFullYear();
    const month = kst.getUTCMonth() + 1;
    const key = `${year}-${month}`;
    const existing = monthMap.get(key);
    if (existing) {
      existing.count++;
    } else {
      monthMap.set(key, { year, month, count: 1 });
    }
  }

  return Array.from(monthMap.values()).sort(
    (a, b) => b.year - a.year || b.month - a.month
  );
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month: monthParam } = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Query 1: Lightweight fetch of all generated_at dates for month tabs
  const { data: allDates } = await supabase
    .from("card_news")
    .select("generated_at")
    .eq("user_id", user.id)
    .order("generated_at", { ascending: false });

  const months = computeMonthsWithCounts(allDates ?? []);

  // Determine selected month
  let selectedYear: number;
  let selectedMonth: number;

  if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
    const [y, m] = monthParam.split("-").map(Number);
    selectedYear = y;
    selectedMonth = m;
  } else if (months.length > 0) {
    // Default to most recent month with data
    selectedYear = months[0].year;
    selectedMonth = months[0].month;
  } else {
    // No cards at all — use KST current date
    const now = new Date();
    const kstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
    selectedYear = kstNow.getUTCFullYear();
    selectedMonth = kstNow.getUTCMonth() + 1;
  }

  // Query 2: Fetch full cards for the selected month only (KST 기준)
  // KST 월초/월말을 UTC로 변환
  const startOfMonth = new Date(Date.UTC(selectedYear, selectedMonth - 1, 1) - 9 * 60 * 60 * 1000);
  const endOfMonth = new Date(Date.UTC(selectedYear, selectedMonth, 1) - 9 * 60 * 60 * 1000 - 1);

  const { data: cards } = await supabase
    .from("card_news")
    .select("*")
    .eq("user_id", user.id)
    .gte("generated_at", startOfMonth.toISOString())
    .lte("generated_at", endOfMonth.toISOString())
    .order("generated_at", { ascending: false });

  const monthCards = (cards as CardNews[]) ?? [];
  const hasAnyCards = (allDates ?? []).length > 0;

  // Fetch cover slides and template config in parallel
  const cardIds = monthCards.map((c) => c.id);
  const [coverSlidesResult, template] = await Promise.all([
    cardIds.length > 0
      ? supabase
          .from("card_slides")
          .select("*")
          .in("card_news_id", cardIds)
          .eq("slide_index", 0)
      : Promise.resolve({ data: [] }),
    fetchTemplateConfig(),
  ]);

  const coverSlides = coverSlidesResult.data;
  const coverSlideMap: Record<string, CardSlide> = {};
  for (const s of (coverSlides as CardSlide[]) ?? []) {
    coverSlideMap[s.card_news_id] = s;
  }

  const templateSlug = template?.slug ?? "default";
  const designConfig: DesignConfig =
    template?.design_config != null && typeof template.design_config === "object" && !Array.isArray(template.design_config)
      ? (template.design_config as unknown as DesignConfig)
      : DEFAULT_DESIGN_CONFIG;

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
      <div style={{ maxWidth: 800, margin: "0 auto" }}>
        <h1
          style={{
            fontSize: 24,
            fontWeight: 800,
            color: T.text,
            margin: "0 0 4px",
            letterSpacing: "-0.02em",
          }}
        >
          히스토리
        </h1>
        <p style={{ fontSize: 14, color: T.dim, marginBottom: 28 }}>
          지금까지 생성된 카드뉴스 모아보기
        </p>

        {!hasAnyCards ? (
          <div style={{ textAlign: "center", padding: "64px 0" }}>
            <div style={{ fontSize: 40, marginBottom: 16 }}>📋</div>
            <p
              style={{
                fontSize: 16,
                fontWeight: 600,
                color: T.sub,
                margin: "0 0 8px",
              }}
            >
              아직 생성된 카드뉴스가 없습니다
            </p>
            <p style={{ fontSize: 14, color: T.dimLight, margin: 0 }}>
              대시보드에서 카드뉴스를 만들어보세요
            </p>
          </div>
        ) : (
          <>
            <MonthTabBar
              months={months}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
            />
            <HistoryContent initialCards={monthCards} coverSlideMap={coverSlideMap} templateSlug={templateSlug} designConfig={designConfig} />
          </>
        )}
      </div>
    </div>
  );
}
