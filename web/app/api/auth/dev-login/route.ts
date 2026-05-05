import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { createClient } from "@/lib/supabase/server";

const DEV_EMAIL = "dev@cardnews.local";

export async function GET(request: Request) {
  const devSecret = process.env.DEV_LOGIN_SECRET;
  if (process.env.NODE_ENV === "production" || !devSecret) {
    return NextResponse.json({ error: "Not available" }, { status: 403 });
  }

  const { origin, searchParams } = new URL(request.url);
  if (searchParams.get("secret") !== devSecret) {
    return NextResponse.json({ error: "Invalid secret" }, { status: 403 });
  }
  const service = createServiceClient();
  const steps: string[] = [];

  try {
    // 1. 테스트 유저 확인/생성
    const { data: existingUsers, error: listErr } = await service.auth.admin.listUsers();
    if (listErr) {
      return NextResponse.json({ error: `listUsers: ${listErr.message}` }, { status: 500 });
    }
    steps.push(`유저 ${existingUsers?.users?.length ?? 0}명`);

    const devUser = existingUsers?.users?.find((u) => u.email === DEV_EMAIL);

    if (!devUser) {
      const { data: newUser, error: createError } = await service.auth.admin.createUser({
        email: DEV_EMAIL,
        password: "dev_test_password_123",
        email_confirm: true,
        user_metadata: { full_name: "Dev User" },
      });
      if (createError) {
        return NextResponse.json({ error: `createUser: ${createError.message}`, steps }, { status: 500 });
      }
      steps.push(`created: ${newUser.user.id}`);
    } else {
      steps.push(`found: ${devUser.id}`);
    }

    // 2. Magic link 생성
    const { data: linkData, error: linkError } = await service.auth.admin.generateLink({
      type: "magiclink",
      email: DEV_EMAIL,
      options: { redirectTo: `${origin}/dashboard` },
    });
    if (linkError || !linkData) {
      return NextResponse.json({ error: `generateLink: ${linkError?.message}`, steps }, { status: 500 });
    }
    steps.push(`link ok`);

    // 3. verifyOtp로 세션 교환
    const supabase = await createClient();
    const { data: verifyData, error: verifyError } = await supabase.auth.verifyOtp({
      token_hash: linkData.properties.hashed_token,
      type: "magiclink",
    });
    if (verifyError) {
      return NextResponse.json({ error: `verifyOtp: ${verifyError.message}`, steps }, { status: 500 });
    }
    steps.push(`session: ${!!verifyData.session}`);

    // 대시보드로 리다이렉트
    return NextResponse.redirect(`${origin}/dashboard`);
  } catch (err) {
    return NextResponse.json({ error: String(err), steps }, { status: 500 });
  }
}
