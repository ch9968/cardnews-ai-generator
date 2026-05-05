"use client";

import { useState } from "react";
import { signInWithEmail } from "@/lib/actions/auth";
import { T } from "@/lib/theme";

const font = `'Pretendard', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    setError(null);

    try {
      const result = await signInWithEmail(email, password);
      if (result && !result.success) {
        setError(result.error);
      }
    } catch {
      // redirect throws on success — this is expected
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: `linear-gradient(135deg, ${T.bg} 0%, #E8EDF5 100%)`,
        fontFamily: font,
      }}
    >
      <div
        style={{
          width: 400,
          padding: "48px 40px",
          borderRadius: 20,
          background: T.white,
          boxShadow: "0 8px 32px rgba(0,0,0,0.08)",
          textAlign: "center",
        }}
      >
        {/* 로고 */}
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 14,
            margin: "0 auto 20px",
            background: `linear-gradient(135deg, ${T.accent}, ${T.accentLight})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 22,
            fontWeight: 800,
            color: "#fff",
            boxShadow: "0 4px 12px rgba(49,130,246,0.25)",
          }}
        >
          C
        </div>

        <h1
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: T.text,
            margin: "0 0 6px",
          }}
        >
          CardNews AI
        </h1>
        <p
          style={{
            fontSize: 14,
            color: T.dim,
            margin: "0 0 36px",
            lineHeight: 1.5,
          }}
        >
          AI가 매일 만드는 브랜드 맞춤 카드뉴스
        </p>

        {error && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              background: "#FEF2F2",
              color: "#DC2626",
              fontSize: 13,
              fontWeight: 600,
              marginBottom: 16,
              textAlign: "left",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="이메일"
            required
            style={{
              width: "100%",
              padding: "13px 16px",
              borderRadius: 12,
              border: `1px solid ${T.border}`,
              background: T.white,
              fontSize: 15,
              color: T.text,
              outline: "none",
              fontFamily: font,
              boxSizing: "border-box",
            }}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="비밀번호"
            required
            minLength={6}
            style={{
              width: "100%",
              padding: "13px 16px",
              borderRadius: 12,
              border: `1px solid ${T.border}`,
              background: T.white,
              fontSize: 15,
              color: T.text,
              outline: "none",
              fontFamily: font,
              boxSizing: "border-box",
            }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: 12,
              border: "none",
              background: T.accent,
              cursor: loading ? "not-allowed" : "pointer",
              fontFamily: font,
              fontSize: 15,
              fontWeight: 600,
              color: "#fff",
              boxShadow: "0 2px 8px rgba(49,130,246,0.3)",
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? "로그인 중..." : "로그인 / 회원가입"}
          </button>
        </form>

        <p
          style={{
            fontSize: 12,
            color: T.dimLight,
            marginTop: 20,
            lineHeight: 1.6,
          }}
        >
          계정이 없으면 자동으로 회원가입됩니다
        </p>
      </div>
    </div>
  );
}
