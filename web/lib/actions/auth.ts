"use server";

import { getSupabaseConfigErrorMessage } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function signInWithEmail(email: string, password: string) {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      // 계정이 없으면 자동 회원가입 시도
      if (error.message.includes("Invalid login credentials")) {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });
        if (signUpError) {
          return { success: false as const, error: signUpError.message };
        }
        // signUp 후 자동 로그인
        const { error: retryError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (retryError) {
          return { success: false as const, error: "회원가입 완료. 이메일 확인 후 로그인해주세요." };
        }
      } else {
        return { success: false as const, error: error.message };
      }
    }
  } catch (error) {
    const message = getSupabaseConfigErrorMessage(error);
    console.error("[auth] signInWithEmail failed:", message);

    if (message.toLowerCase().includes("fetch failed")) {
      return {
        success: false as const,
        error:
          "Supabase 연결에 실패했습니다. NEXT_PUBLIC_SUPABASE_URL이 실제 Project URL인지 확인해주세요.",
      };
    }

    return { success: false as const, error: message };
  }

  // redirect()는 NEXT_REDIRECT를 throw하므로 반드시 try/catch 바깥에서 호출
  redirect("/dashboard");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
