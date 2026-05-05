"use client";

import { useState } from "react";
import { PlusIcon } from "@/components/icons";
import { T } from "@/lib/theme";
import { GenerateModal } from "./GenerateModal";

interface DashboardHeaderProps {
  dateStr: string;
}

export function DashboardHeader({ dateStr }: DashboardHeaderProps) {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 28,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 24,
              fontWeight: 800,
              color: T.text,
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            오늘의 카드뉴스
          </h1>
          <p style={{ fontSize: 14, color: T.dim, margin: "5px 0 0" }}>
            {dateStr}
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            onClick={() => setShowModal(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 16px",
              borderRadius: 10,
              border: "none",
              background: T.accent,
              color: T.white,
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <PlusIcon /> 직접 만들기
          </button>
        </div>
      </div>

      {showModal && <GenerateModal onClose={() => setShowModal(false)} />}
    </>
  );
}
