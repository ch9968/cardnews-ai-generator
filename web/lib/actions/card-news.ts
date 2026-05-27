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
 * 카드 레코드만 즉시 생성하고 ID를 반환합니다 (주제는 비워둠).
 * 실제 주제 선정(최신 뉴스 크롤링 + AI 선정) + AI 생성은
 * FastAPI /generate-card 에서 백그라운드로 처리합니다.
 */
export async function startGeneration(): Promise<ActionResult<string>> {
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
      title: "주제 선정 중...",
      topic: "",
      status: "generating",
      generation_progress: 0,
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
