const INVALID_HOSTS = new Set(["localhost.supabase.co"]);

function isPlaceholder(value: string) {
  const normalized = value.trim().toLowerCase();
  return (
    normalized.length === 0 ||
    normalized === "dummy" ||
    normalized.includes("<project-ref>") ||
    normalized.includes("<paste-your-") ||
    normalized.includes("<put_your_") ||
    normalized.includes("generate-at-supabase-dashboard") ||
    normalized.includes(".dummy")
  );
}

function validateSupabaseUrl(url: string) {
  if (isPlaceholder(url)) {
    throw new Error(
      "Supabase 설정 오류: NEXT_PUBLIC_SUPABASE_URL에 실제 Project URL이 필요합니다. Supabase Dashboard -> Settings -> API -> Project URL 값을 넣어주세요."
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(
      "Supabase 설정 오류: NEXT_PUBLIC_SUPABASE_URL이 올바른 URL 형식이 아닙니다."
    );
  }

  if (INVALID_HOSTS.has(parsed.host)) {
    throw new Error(
      "Supabase 설정 오류: localhost.supabase.co는 잘못된 호스트입니다. https://<project-ref>.supabase.co 형태의 실제 Project URL을 사용해주세요."
    );
  }
}

function validateKey(name: string, value: string) {
  if (isPlaceholder(value)) {
    throw new Error(
      `Supabase 설정 오류: ${name}에 실제 Supabase 키가 필요합니다. Dashboard -> Settings -> API에서 복사해 넣어주세요.`
    );
  }
}

export function getBrowserSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

  validateSupabaseUrl(url);
  validateKey("NEXT_PUBLIC_SUPABASE_ANON_KEY", anonKey);

  return { url, anonKey };
}

export function getServiceSupabaseEnv() {
  const { url } = getBrowserSupabaseEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";

  validateKey("SUPABASE_SERVICE_ROLE_KEY", serviceRoleKey);

  return { url, serviceRoleKey };
}

export function getSupabaseConfigErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return "Supabase 설정을 확인해주세요.";
}
