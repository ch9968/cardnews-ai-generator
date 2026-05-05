import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { CardDetailClient } from "@/components/card/CardDetailClient";
import { fetchTemplateConfig } from "@/lib/actions/settings";
import { DEFAULT_DESIGN_CONFIG } from "@/lib/theme";
import type { DesignConfig } from "@/components/templates/types";

export default async function CardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: card }, { data: slides }, template] = await Promise.all([
    supabase
      .from("card_news")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single(),
    supabase
      .from("card_slides")
      .select("*")
      .eq("card_news_id", id)
      .eq("user_id", user.id)
      .order("slide_index", { ascending: true }),
    fetchTemplateConfig(),
  ]);

  if (!card) return notFound();

  const templateSlug = template?.slug ?? "default";
  const designConfig: DesignConfig =
    template?.design_config != null && typeof template.design_config === "object" && !Array.isArray(template.design_config)
      ? (template.design_config as unknown as DesignConfig)
      : DEFAULT_DESIGN_CONFIG;

  return (
    <CardDetailClient
      card={card}
      initialSlides={slides ?? []}
      templateSlug={templateSlug}
      designConfig={designConfig}
    />
  );
}
