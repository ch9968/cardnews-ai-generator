"use client";

import { useState, useTransition } from "react";
import { T } from "@/lib/theme";
import { PlusIcon, TrashIcon, EyeIcon, EyeOffIcon } from "@/components/icons";
import { saveApiKey, deleteApiKey } from "@/lib/actions/settings";
import type { ApiKeyDisplay } from "@/types";

const PROVIDERS = [
  { value: "google" as const, name: "Google AI Studio", initial: "G", color: "#4285F4" },
  { value: "anthropic" as const, name: "Anthropic Claude", initial: "A", color: "#D4A274" },
];

interface ApiKeyManagerProps {
  apiKeys: ApiKeyDisplay[];
  providerCosts: Record<string, number>;
}

export function ApiKeyManager({ apiKeys, providerCosts }: ApiKeyManagerProps) {
  const [keys, setKeys] = useState(apiKeys);
  const [showForm, setShowForm] = useState(false);
  const [provider, setProvider] = useState<"anthropic" | "google">("google");
  const [keyValue, setKeyValue] = useState("");
  const [isPending, startTransition] = useTransition();
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function handleAdd() {
    if (!keyValue.trim()) return;
    setAddError(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.append("provider", provider);
      fd.append("key", keyValue.trim());
      const result = await saveApiKey(fd);
      if (result.success && result.data) {
        setKeys((prev) => [result.data!, ...prev]);
        setKeyValue("");
        setShowForm(false);
      } else if (!result.success) {
        setAddError(result.error);
      }
    });
  }

  function handleDelete(id: string) {
    setDeleteError(null);
    startTransition(async () => {
      setDeleteTarget(id);
      const result = await deleteApiKey(id);
      if (result.success) {
        setKeys((prev) => prev.filter((k) => k.id !== id));
      } else {
        setDeleteError(result.error);
      }
      setDeleteTarget(null);
    });
  }

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 14,
        }}
      >
        <span style={{ fontSize: 16, fontWeight: 700, color: T.text }}>
          연결된 API Keys
        </span>
        <button
          onClick={() => setShowForm(!showForm)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            padding: "7px 14px",
            borderRadius: 8,
            border: `1px solid ${T.border}`,
            background: T.white,
            color: T.accent,
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <PlusIcon />
          추가
        </button>
      </div>

      {showForm && (
        <div
          style={{
            padding: "20px 24px",
            borderRadius: T.radiusL,
            background: T.white,
            boxShadow: T.shadow,
            marginBottom: 12,
          }}
        >
          <div style={{ marginBottom: 14 }}>
            <label
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: T.sub,
                marginBottom: 8,
                display: "block",
              }}
            >
              프로바이더
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              {PROVIDERS.map((p) => (
                <div
                  key={p.value}
                  onClick={() => setProvider(p.value)}
                  style={{
                    flex: 1,
                    padding: "10px 16px",
                    borderRadius: 10,
                    border: `1px solid ${provider === p.value ? T.accent : T.border}`,
                    background: provider === p.value ? T.accentBg : T.white,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 7,
                      background: `${p.color}20`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 13,
                      fontWeight: 700,
                      color: p.color,
                    }}
                  >
                    {p.initial}
                  </div>
                  <span
                    style={{
                      fontSize: 14,
                      fontWeight: 600,
                      color: provider === p.value ? T.accent : T.sub,
                    }}
                  >
                    {p.name}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: T.sub,
                marginBottom: 8,
                display: "block",
              }}
            >
              API Key
            </label>
            <input
              type="password"
              value={keyValue}
              onChange={(e) => setKeyValue(e.target.value)}
              placeholder={provider === "google" ? "AIza..." : "sk-ant-..."}
              style={{
                width: "100%",
                padding: "10px 14px",
                borderRadius: 10,
                border: `1px solid ${T.border}`,
                background: T.bg,
                fontSize: 14,
                color: T.text,
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          {addError && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: 8,
                background: "#FFF0F1",
                color: T.red,
                fontSize: 13,
                fontWeight: 500,
                marginBottom: 12,
              }}
            >
              {addError}
            </div>
          )}

          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button
              onClick={() => {
                setShowForm(false);
                setKeyValue("");
                setAddError(null);
              }}
              style={{
                padding: "8px 18px",
                borderRadius: 8,
                border: `1px solid ${T.border}`,
                background: T.white,
                color: T.sub,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              취소
            </button>
            <button
              onClick={handleAdd}
              disabled={isPending || !keyValue.trim()}
              style={{
                padding: "8px 18px",
                borderRadius: 8,
                border: "none",
                background:
                  isPending || !keyValue.trim() ? T.dimLight : T.accent,
                color: "#fff",
                fontSize: 13,
                fontWeight: 600,
                cursor:
                  isPending || !keyValue.trim() ? "not-allowed" : "pointer",
              }}
            >
              {isPending ? "저장 중..." : "저장"}
            </button>
          </div>
        </div>
      )}

      {deleteError && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 8,
            background: "#FFF0F1",
            color: T.red,
            fontSize: 13,
            fontWeight: 500,
            marginBottom: 12,
          }}
        >
          {deleteError}
        </div>
      )}

      {keys.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {keys.map((apiKey) => {
            const config =
              apiKey.provider === "google"
                ? { name: "Google AI Studio", initial: "G", color: "#4285F4" }
                : { name: "Anthropic Claude", initial: "A", color: "#D4A274" };

            return (
              <div
                key={apiKey.id}
                style={{
                  padding: "20px 24px",
                  borderRadius: T.radiusL,
                  background: T.white,
                  boxShadow: T.shadow,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 12 }}
                  >
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 10,
                        background: `${config.color}20`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 17,
                        fontWeight: 700,
                        color: config.color,
                      }}
                    >
                      {config.initial}
                    </div>
                    <div>
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 700,
                          color: T.text,
                        }}
                      >
                        {config.name}
                      </div>
                      <div
                        style={{ fontSize: 12, color: T.dim, marginTop: 2 }}
                      >
                        {apiKey.key_hint}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        padding: "3px 10px",
                        borderRadius: 20,
                        background: T.greenBg,
                        color: T.green,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      연결됨
                    </div>
                    <button
                      onClick={() => handleDelete(apiKey.id)}
                      disabled={deleteTarget === apiKey.id}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        border: `1px solid ${T.border}`,
                        background: T.white,
                        color: deleteTarget === apiKey.id ? T.dimLight : T.red,
                        cursor:
                          deleteTarget === apiKey.id
                            ? "not-allowed"
                            : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 10,
                  }}
                >
                  {[
                    {
                      label: "이번 달 사용 비용",
                      value: `$${(providerCosts[apiKey.provider] ?? 0).toFixed(2)}`,
                    },
                    {
                      label: "등록일",
                      value: new Date(apiKey.created_at).toLocaleDateString(
                        "ko-KR"
                      ),
                    },
                  ].map((s, i) => (
                    <div
                      key={i}
                      style={{
                        padding: "12px 14px",
                        borderRadius: 10,
                        background: T.bg,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 12,
                          color: T.dim,
                          marginBottom: 4,
                        }}
                      >
                        {s.label}
                      </div>
                      <div
                        style={{ fontSize: 16, fontWeight: 700, color: T.text }}
                      >
                        {s.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        !showForm && (
          <div
            style={{
              padding: "32px 24px",
              borderRadius: T.radiusL,
              background: T.white,
              boxShadow: T.shadow,
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 32, marginBottom: 12 }}>🔑</div>
            <p
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: T.sub,
                margin: "0 0 6px",
              }}
            >
              등록된 API 키가 없습니다
            </p>
            <p style={{ fontSize: 13, color: T.dimLight, margin: 0 }}>
              AI 카드뉴스 생성을 위해 Google AI Studio 및 Anthropic API 키가 필요합니다
            </p>
          </div>
        )
      )}
    </div>
  );
}
