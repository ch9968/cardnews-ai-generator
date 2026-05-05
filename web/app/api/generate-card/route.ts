import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { cardId, autoTopic } = body;
  if (!cardId) {
    return NextResponse.json(
      { error: "cardId is required" },
      { status: 400 }
    );
  }

  const apiBaseUrl = process.env.API_BASE_URL;
  const apiSecretKey = process.env.API_SECRET_KEY;
  if (!apiBaseUrl || !apiSecretKey) {
    return NextResponse.json(
      { error: "Backend API가 설정되지 않았습니다" },
      { status: 500 }
    );
  }

  // Fire-and-forget: send request to Heroku but don't await response.
  // Progress tracking is done via DB polling on the dashboard.
  fetch(`${apiBaseUrl}/generate-card`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": apiSecretKey,
    },
    body: JSON.stringify({ card_id: cardId, user_id: user.id, auto_topic: autoTopic || false }),
  }).catch((err) => {
    console.error("[generate-card proxy] Fire-and-forget error:", err);
  });

  return NextResponse.json({ success: true, cardId });
}
