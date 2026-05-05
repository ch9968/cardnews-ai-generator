"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ActionResult } from "@/types";
import { fetchApiKey } from "@/lib/supabase/helpers";

// form action용 래퍼 (hidden input에서 id를 읽음)
export async function approveCardForm(formData: FormData): Promise<void> {
  const id = formData.get("id") as string;
  if (id) await approveCard(id);
}

export async function approveCard(id: string): Promise<ActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다." };

  const { error } = await supabase
    .from("card_news")
    .update({ status: "approved", approved_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard");
  return { success: true };
}

export async function updatePublishTime(
  id: string,
  time: string,
): Promise<ActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다." };

  // time = "HH:mm" (KST) — 오늘 KST 날짜와 결합 후 UTC로 변환
  const [hours, minutes] = time.split(":").map(Number);
  const now = new Date();
  const kstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const publishTime = new Date(Date.UTC(
    kstNow.getUTCFullYear(),
    kstNow.getUTCMonth(),
    kstNow.getUTCDate(),
    hours,
    minutes,
    0,
    0
  ) - 9 * 60 * 60 * 1000);

  const { error } = await supabase
    .from("card_news")
    .update({ publish_time: publishTime.toISOString() })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard");
  return { success: true };
}

/**
 * 카드 레코드만 즉시 생성 (status: generating)하고 ID를 반환합니다.
 * 실제 AI 생성은 /api/generate-card 라우트에서 백그라운드로 진행됩니다.
 */
export async function startCardGeneration(
  topic: string,
  slideCount: number = 5,
): Promise<ActionResult<string>> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다." };

  // API 키 존재 여부 사전 확인 (DB → 환경변수 폴백)
  const hasApiKey = await fetchApiKey(supabase, user.id, "google");
  if (!hasApiKey) {
    return {
      success: false,
      error:
        "Google API 키가 등록되지 않았습니다. 설정에서 키를 추가해주세요.",
    };
  }

  const { data: card, error: cardError } = await supabase
    .from("card_news")
    .insert({
      user_id: user.id,
      title: topic.slice(0, 60),
      topic,
      status: "generating",
      generation_progress: 0,
      is_auto_gen: false,
      slide_count: slideCount,
    })
    .select("id")
    .single();

  if (cardError || !card) {
    return { success: false, error: cardError?.message ?? "카드 생성 실패" };
  }

  revalidatePath("/dashboard");
  return { success: true, data: card.id };
}

/**
 * 자동 생성: 카드 2개를 즉시 생성하고 ID를 반환합니다.
 * 실제 주제 선정 + AI 생성은 FastAPI /generate-card 에서 auto_topic=true로 처리합니다.
 * 첫 번째 카드는 "generating", 두 번째는 "queued" 상태로 생성됩니다.
 */
export async function startAutoGeneration(): Promise<ActionResult<string[]>> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다." };

  const hasApiKey = await fetchApiKey(supabase, user.id, "google");
  if (!hasApiKey) {
    return {
      success: false,
      error:
        "Google API 키가 등록되지 않았습니다. 설정에서 키를 추가해주세요.",
    };
  }

  const TOPIC_COUNT = 2;
  const cardIds: string[] = [];

  for (let i = 0; i < TOPIC_COUNT; i++) {
    const { data: card, error: cardError } = await supabase
      .from("card_news")
      .insert({
        user_id: user.id,
        title: "주제 선정 중...",
        topic: "",
        status: i === 0 ? "generating" : "queued",
        generation_progress: 0,
        is_auto_gen: true,
        slide_count: 5,
      })
      .select("id")
      .single();

    if (cardError || !card) continue;
    cardIds.push(card.id);
  }

  if (cardIds.length === 0) {
    return { success: false, error: "카드 레코드 생성에 실패했습니다." };
  }

  revalidatePath("/dashboard");
  return { success: true, data: cardIds };
}

/**
 * 주제 자동 선택: 카드 레코드만 즉시 생성하고 ID를 반환합니다.
 * 실제 주제 선정 + AI 생성은 FastAPI /generate-card 에서 auto_topic=true로 처리합니다.
 */
export async function startAutoTopicGeneration(): Promise<ActionResult<string>> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다." };

  const hasApiKey = await fetchApiKey(supabase, user.id, "google");
  if (!hasApiKey) {
    return {
      success: false,
      error:
        "Google API 키가 등록되지 않았습니다. 설정에서 키를 추가해주세요.",
    };
  }

  const { data: card, error: cardError } = await supabase
    .from("card_news")
    .insert({
      user_id: user.id,
      title: "주제 선정 중...",
      topic: "",
      status: "generating",
      generation_progress: 0,
      is_auto_gen: true,
      slide_count: 5,
    })
    .select("id")
    .single();

  if (cardError || !card) {
    return { success: false, error: cardError?.message ?? "카드 생성 실패" };
  }

  revalidatePath("/dashboard");
  return { success: true, data: card.id };
}

export async function activateQueuedCard(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다." };

  const { error } = await supabase
    .from("card_news")
    .update({ status: "generating" })
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("status", "queued");

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteCard(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다." };

  const { data: card } = await supabase
    .from("card_news")
    .select("id, status")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!card) return { success: false, error: "카드를 찾을 수 없습니다." };
  if (card.status === "generating") {
    return { success: false, error: "생성 중인 카드는 삭제할 수 없습니다." };
  }

  const { error } = await supabase
    .from("card_news")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/dashboard");
  revalidatePath("/history");
  return { success: true };
}
