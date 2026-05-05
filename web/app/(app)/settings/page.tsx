import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { T } from "@/lib/theme";
import { SettingsForm } from "@/components/settings/SettingsForm";
import type { UserSettings, UserProfile } from "@/types";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [
    { data: profile },
    { data: settings },
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase.from("settings").select("*").eq("user_id", user.id).single(),
  ]);

  const userProfile = profile as UserProfile | null;
  const userSettings = settings as UserSettings | null;

  const initials =
    userProfile?.full_name?.[0]?.toUpperCase() ??
    user.email?.[0]?.toUpperCase() ??
    "?";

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
          설정
        </h1>
        <p style={{ fontSize: 14, color: T.dim, marginBottom: 28 }}>
          카드뉴스 자동 생성을 관리하세요
        </p>

        {/* 자동 생성 설정 */}
        <SettingsForm settings={userSettings} />

        {/* 계정 정보 */}
        <div style={{ marginTop: 28 }}>
          <span
            style={{
              fontSize: 16,
              fontWeight: 700,
              color: T.text,
              display: "block",
              marginBottom: 14,
            }}
          >
            계정
          </span>
          <div
            style={{
              padding: "18px 22px",
              borderRadius: T.radiusL,
              background: T.white,
              boxShadow: T.shadow,
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: T.accentBg,
                color: T.accent,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 18,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {initials}
            </div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: T.text }}>
                {userProfile?.full_name ?? "사용자"}
              </div>
              <div style={{ fontSize: 13, color: T.dim, marginTop: 2 }}>
                {user.email}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
