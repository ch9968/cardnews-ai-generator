"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { T } from "@/lib/theme";
import { deleteCard } from "@/lib/actions/card-news";

interface DeleteCardDialogProps {
  cardId: string;
  cardTitle: string;
  open: boolean;
  onClose: () => void;
  redirectAfter?: boolean;
  onDeleted?: () => void;
}

export function DeleteCardDialog({
  cardId,
  cardTitle,
  open,
  onClose,
  redirectAfter,
  onDeleted,
}: DeleteCardDialogProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      const result = await deleteCard(cardId);
      if (result.success) {
        onClose();
        if (onDeleted) onDeleted();
        if (redirectAfter) router.push("/history");
      } else {
        setError(result.error);
      }
    } catch {
      setError("삭제 중 오류가 발생했습니다.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Overlay */}
      <div
        onClick={deleting ? undefined : onClose}
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          backdropFilter: "blur(4px)",
        }}
      />
      {/* Content */}
      <div
        style={{
          position: "relative",
          width: 400,
          maxWidth: "calc(100% - 32px)",
          background: T.white,
          borderRadius: 20,
          boxShadow: "0 8px 30px rgba(0,0,0,0.15)",
          padding: 32,
        }}
      >
        <h3
          style={{
            fontSize: 18,
            fontWeight: 700,
            color: T.text,
            margin: "0 0 12px",
          }}
        >
          카드뉴스 삭제
        </h3>
        <p
          style={{
            fontSize: 14,
            color: T.sub,
            margin: "0 0 16px",
            lineHeight: 1.6,
          }}
        >
          이 카드뉴스와 모든 슬라이드가 영구적으로 삭제됩니다.
        </p>

        {/* Card title preview */}
        <div
          style={{
            background: T.bg,
            borderRadius: 10,
            padding: 12,
            marginBottom: 20,
          }}
        >
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: T.text,
            }}
          >
            {cardTitle}
          </span>
        </div>

        {/* Error */}
        {error && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              background: T.redBg,
              color: T.red,
              fontSize: 13,
              fontWeight: 500,
              marginBottom: 16,
            }}
          >
            {error}
          </div>
        )}

        {/* Buttons */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 8,
          }}
        >
          <button
            onClick={onClose}
            disabled={deleting}
            style={{
              padding: "9px 20px",
              borderRadius: 10,
              border: `1px solid ${T.border}`,
              background: T.white,
              color: T.sub,
              fontSize: 14,
              fontWeight: 600,
              cursor: deleting ? "not-allowed" : "pointer",
              fontFamily: "inherit",
            }}
          >
            취소
          </button>
          <button
            onClick={handleDelete}
            disabled={deleting}
            style={{
              padding: "9px 20px",
              borderRadius: 10,
              border: "none",
              background: T.red,
              color: "#fff",
              fontSize: 14,
              fontWeight: 600,
              cursor: deleting ? "not-allowed" : "pointer",
              opacity: deleting ? 0.7 : 1,
              fontFamily: "inherit",
              boxShadow: "0 1px 3px rgba(240,68,82,0.3)",
            }}
          >
            {deleting ? "삭제 중..." : "삭제"}
          </button>
        </div>
      </div>
    </div>
  );
}
