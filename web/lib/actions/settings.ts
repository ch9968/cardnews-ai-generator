"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { ActionResult, ApiKeyDisplay } from "@/types";
import type { Tables } from "@/types/supabase";

export type TemplateRow = Tables<"templates">;

export async function fetchTemplateConfig(): Promise<TemplateRow | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: settings } = await supabase
    .from("settings")
    .select("template_id")
    .eq("user_id", user.id)
    .single();

  if (!settings?.template_id) return null;

  const { data: template } = await supabase
    .from("templates")
    .select("*")
    .eq("id", settings.template_id)
    .single();

  return template ?? null;
}

export async function updateSettings(
  formData: FormData
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다" };

  const daily_count_raw = parseInt(formData.get("daily_count") as string);
  const daily_count = isNaN(daily_count_raw) || daily_count_raw < 1 || daily_count_raw > 10
    ? 1
    : daily_count_raw;
  const auto_gen_enabled = formData.get("auto_gen_enabled") === "true";
  const slots = formData.getAll("publish_slots") as string[];
  // HH:mm 형식 검증
  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  const validSlots = slots.filter((s) => timeRegex.test(s));
  const publish_slots = validSlots.length > 0 ? validSlots : ["18:00"];
  const upsertData: Record<string, unknown> = {
    user_id: user.id,
    daily_count,
    publish_slots,
    auto_gen_enabled,
  };

  const { error } = await supabase
    .from("settings")
    .upsert(upsertData, { onConflict: "user_id" });

  if (error) return { success: false, error: error.message };

  revalidatePath("/settings");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function saveApiKey(
  formData: FormData
): Promise<ActionResult<ApiKeyDisplay>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다" };

  const provider = formData.get("provider") as "anthropic" | "google";
  const key = formData.get("key") as string;

  if (!provider || !key) {
    return { success: false, error: "프로바이더와 키를 입력해주세요" };
  }

  // Create a hint: show first 7 and last 4 chars
  const key_hint =
    key.length > 11
      ? `${key.slice(0, 7)}...${key.slice(-4)}`
      : `${key.slice(0, 3)}...`;

  // 기존 키가 있으면 encrypted_key와 key_hint만 업데이트 (비용 초기화 방지)
  // 없으면 신규 삽입
  const { data: existing } = await supabase
    .from("api_keys")
    .select("id")
    .eq("user_id", user.id)
    .eq("provider", provider)
    .single();

  let data, error;
  if (existing) {
    ({ data, error } = await supabase
      .from("api_keys")
      .update({ encrypted_key: key, key_hint })
      .eq("id", existing.id)
      .eq("user_id", user.id)
      .select("id, provider, key_hint, total_cost_usd, created_at")
      .single());
  } else {
    ({ data, error } = await supabase
      .from("api_keys")
      .insert({
        user_id: user.id,
        provider,
        encrypted_key: key,
        key_hint,
        total_cost_usd: 0,
      })
      .select("id, provider, key_hint, total_cost_usd, created_at")
      .single());
  }

  if (error) {
    const providerName = provider === "google" ? "Google" : "Anthropic";
    const msg = error.message.includes("unique") || error.message.includes("duplicate")
      ? `이미 ${providerName} 키가 등록되어 있습니다. 기존 키를 삭제 후 다시 시도하세요.`
      : error.message;
    return { success: false, error: msg };
  }

  revalidatePath("/settings");
  return { success: true, data: data as ApiKeyDisplay };
}

export async function deleteApiKey(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다" };

  const { error } = await supabase
    .from("api_keys")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/settings");
  return { success: true };
}
