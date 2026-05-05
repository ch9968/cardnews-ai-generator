"use client";

import { useState, useTransition } from "react";
import { ClockIcon, ChevDownIcon } from "@/components/icons";
import { T } from "@/lib/theme";
import { updatePublishTime } from "@/lib/actions/card-news";

interface TimePickerInlineProps {
  cardId: string;
  value: string; // "HH:mm"
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINS = ["00", "15", "30", "45"];

function formatTime(time: string): string {
  const [hh, mm] = time.split(":");
  const hr = parseInt(hh);
  return `${hr < 12 ? "오전" : "오후"} ${hr === 0 ? 12 : hr > 12 ? hr - 12 : hr}:${mm}`;
}

export function TimePickerInline({ cardId, value }: TimePickerInlineProps) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState(value);
  const [, startTransition] = useTransition();
  const [h, m] = time.split(":");

  function handleChange(newTime: string) {
    setTime(newTime);
    startTransition(async () => {
      await updatePublishTime(cardId, newTime);
    });
  }

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <div
        onClick={() => setOpen(!open)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          padding: "4px 10px",
          borderRadius: 8,
          background: T.accentBg,
          color: T.accent,
          fontSize: 12,
          fontWeight: 600,
          cursor: "pointer",
          border: `1px solid ${T.accent}30`,
          userSelect: "none",
        }}
      >
        <ClockIcon /> {formatTime(time)} <ChevDownIcon />
      </div>

      {open && (
        <>
          <div
            onClick={() => setOpen(false)}
            style={{ position: "fixed", inset: 0, zIndex: 50 }}
          />
          <div
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              marginTop: 6,
              zIndex: 51,
              background: T.white,
              borderRadius: 12,
              boxShadow: T.shadowL,
              padding: 12,
              display: "flex",
              gap: 6,
            }}
          >
            {/* 시 */}
            <div style={{ maxHeight: 180, overflowY: "auto" }}>
              <div
                style={{
                  fontSize: 10,
                  color: T.dimLight,
                  fontWeight: 600,
                  padding: "2px 8px",
                  marginBottom: 4,
                }}
              >
                시
              </div>
              {HOURS.map((hh) => (
                <div
                  key={hh}
                  onClick={() => handleChange(`${hh}:${m}`)}
                  style={{
                    padding: "5px 12px",
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                    background: hh === h ? T.accentBg : "transparent",
                    color: hh === h ? T.accent : T.sub,
                    minWidth: 36,
                    textAlign: "center",
                  }}
                >
                  {hh}
                </div>
              ))}
            </div>

            <div style={{ width: 1, background: T.borderLight }} />

            {/* 분 */}
            <div>
              <div
                style={{
                  fontSize: 10,
                  color: T.dimLight,
                  fontWeight: 600,
                  padding: "2px 8px",
                  marginBottom: 4,
                }}
              >
                분
              </div>
              {MINS.map((mm) => (
                <div
                  key={mm}
                  onClick={() => {
                    handleChange(`${h}:${mm}`);
                    setOpen(false);
                  }}
                  style={{
                    padding: "5px 12px",
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                    background: mm === m ? T.accentBg : "transparent",
                    color: mm === m ? T.accent : T.sub,
                    minWidth: 36,
                    textAlign: "center",
                  }}
                >
                  {mm}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
