import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/Sidebar";
import type { UserProfile } from "@/types";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const userProfile: UserProfile = profile ?? {
    id: user.id,
    email: user.email ?? "",
    full_name: null,
    avatar_url: null,
    created_at: user.created_at,
  };

  return (
    <div className="flex min-h-screen" style={{ background: "#F4F5F7" }}>
      <Sidebar user={userProfile} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
