"use client";

import { useState, useTransition } from "react";
import { T } from "@/lib/theme";
import { ZapIcon } from "@/components/icons";
import { updateSettings } from "@/lib/actions/settings";
import type { UserSettings } from "@/types";

interface SettingsFormProps {
  settings: UserSettings | null;
}

export function SettingsForm({ settings }: SettingsFormProps) {
  const [dailyCount, setDailyCount] = useState(settings?.daily_count ?? 1);
  const [autoGen, setAutoGen] = useState(settings?.auto_gen_enabled ?? false);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleCountChange(n: number) {
    setDailyCount(n);
  }

  function handleSave() {
    startTransition(async () => {
      const fd = new FormData();
      fd.append("daily_count", String(dailyCount));
      fd.append("auto_gen_enabled", String(autoGen));
      const result = await updateSettings(fd);
      if (result.success) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    });
  }

  return (
    <div
      style={{
        padding: "24px 28px",
        borderRadius: T.radiusL,
        background: T.white,
        boxShadow: T.shadow,
        marginBottom: 28,
      }}
    >
      {/* 섹션 헤더 */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 20,
        }}
      >
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: 8,
            background: T.accentBg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: T.accent,
          }}
        >
          <ZapIcon />
        </div>
        <span style={{ fontSize: 16, fontWeight: 700, color: T.text }}>
          자동 생성 설정
        </span>
      </div>

      {/* 안내 배너 */}
      <div
        style={{
          padding: "12px 16px",
          borderRadius: 10,
          background: T.bg,
          marginBottom: 20,
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span style={{ fontSize: 13, color: T.sub }}>
          자동 생성이 켜져 있으면 매일 카드뉴스가 자동으로 생성됩니다
        </span>
      </div>

      {/* 자동 생성 토글 */}
      <div style={{ marginBottom: 24 }}>
        <label
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: T.sub,
            marginBottom: 8,
            display: "block",
          }}
        >
          자동 생성
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          {[
            { label: "켜짐", value: true },
            { label: "꺼짐", value: false },
          ].map(({ label, value }) => (
            <div
              key={label}
              onClick={() => setAutoGen(value)}
              style={{
                padding: "8px 20px",
                borderRadius: 10,
                fontSize: 14,
                fontWeight: 600,
                cursor: "pointer",
                background: autoGen === value ? T.accent : T.white,
                color: autoGen === value ? "#fff" : T.sub,
                border: `1px solid ${autoGen === value ? T.accent : T.border}`,
                boxShadow: autoGen === value
                  ? "0 2px 8px rgba(49,130,246,0.3)"
                  : T.shadow,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>

      {/* 일일 생성 개수 */}
      <div style={{ marginBottom: 24 }}>
        <label
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: T.sub,
            marginBottom: 8,
            display: "block",
          }}
        >
          매일 생성할 카드뉴스 개수
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <div
              key={n}
              onClick={() => handleCountChange(n)}
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 16,
                fontWeight: 700,
                cursor: "pointer",
                background: dailyCount === n ? T.accent : T.white,
                color: dailyCount === n ? "#fff" : T.sub,
                border: `1px solid ${dailyCount === n ? T.accent : T.border}`,
                boxShadow:
                  dailyCount === n
                    ? "0 2px 8px rgba(49,130,246,0.3)"
                    : T.shadow,
              }}
            >
              {n}
            </div>
          ))}
        </div>
      </div>

      {/* 저장 버튼 */}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <button
          onClick={handleSave}
          disabled={isPending}
          style={{
            padding: "10px 24px",
            borderRadius: 10,
            border: "none",
            background: saved ? T.green : isPending ? T.dimLight : T.accent,
            color: "#fff",
            fontSize: 14,
            fontWeight: 600,
            cursor: isPending ? "not-allowed" : "pointer",
          }}
        >
          {saved ? "저장됨 ✓" : isPending ? "저장 중..." : "저장"}
        </button>
      </div>
    </div>
  );
}
