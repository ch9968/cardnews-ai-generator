"use client";

import { useRouter } from "next/navigation";
import { useRef, useEffect, useTransition } from "react";
import { T } from "@/lib/theme";

interface MonthTab {
  year: number;
  month: number;
  count: number;
}

interface MonthTabBarProps {
  months: MonthTab[];
  selectedYear: number;
  selectedMonth: number;
}

export function MonthTabBar({ months, selectedYear, selectedMonth }: MonthTabBarProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (activeRef.current) {
      activeRef.current.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
  }, [selectedYear, selectedMonth]);

  const currentYear = new Date().getFullYear();

  const handleClick = (year: number, month: number) => {
    startTransition(() => {
      router.push(`/history?month=${year}-${String(month).padStart(2, "0")}`);
    });
  };

  return (
    <div
      style={{
        position: "sticky",
        top: 0,
        zIndex: 20,
        background: T.bg,
        paddingBottom: 16,
        marginBottom: 8,
      }}
    >
      <div
        ref={scrollRef}
        style={{
          display: "flex",
          gap: 8,
          overflowX: "auto",
          paddingBottom: 4,
          scrollbarWidth: "none",
        }}
      >
        {months.map((m) => {
          const isActive = m.year === selectedYear && m.month === selectedMonth;
          const showYear = m.year !== currentYear;
          const label = showYear ? `${m.year}년 ${m.month}월` : `${m.month}월`;

          return (
            <button
              key={`${m.year}-${m.month}`}
              ref={isActive ? activeRef : undefined}
              onClick={() => handleClick(m.year, m.month)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 16px",
                borderRadius: 20,
                border: isActive ? "none" : `1px solid ${T.border}`,
                background: isActive ? T.accent : T.white,
                color: isActive ? "#fff" : T.sub,
                fontSize: 14,
                fontWeight: isActive ? 700 : 500,
                cursor: "pointer",
                whiteSpace: "nowrap",
                flexShrink: 0,
                fontFamily: "inherit",
                opacity: isPending ? 0.7 : 1,
                transition: "all 0.15s",
              }}
            >
              {label}
              <span
                style={{
                  fontSize: 12,
                  opacity: 0.7,
                }}
              >
                {m.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
