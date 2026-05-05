"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { ActionResult } from "@/types";

export async function updateSlide(
  slideId: string,
  cardId: string,
  data: {
    heading?: string;
    body?: string | null;
    text_color?: string;
    font_size_heading?: number;
    font_size_body?: number;
    image_url?: string | null;
    category_tag?: string | null;
  }
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다." };

  const { error } = await supabase
    .from("card_slides")
    .update(data)
    .eq("id", slideId)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath(`/card/${cardId}`);
  return { success: true };
}

export async function fetchSlides(
  cardId: string
): Promise<import("@/types").CardSlide[] | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("card_slides")
    .select("*")
    .eq("card_news_id", cardId)
    .eq("user_id", user.id)
    .order("slide_index", { ascending: true });

  return data as import("@/types").CardSlide[] | null;
}

export async function approveCardFromDetail(id: string): Promise<ActionResult> {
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

  revalidatePath(`/card/${id}`);
  revalidatePath("/dashboard");
  return { success: true };
}

export async function requestRevision(
  id: string,
  note: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "인증이 필요합니다." };

  const { error } = await supabase
    .from("card_news")
    .update({ status: "revision_requested", revision_note: note })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) return { success: false, error: error.message };

  revalidatePath(`/card/${id}`);
  revalidatePath("/dashboard");
  return { success: true };
}
