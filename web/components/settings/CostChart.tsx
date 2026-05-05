"use client";

import { T } from "@/lib/theme";
import { BarIcon } from "@/components/icons";

interface DailyData {
  date: string;
  cost_usd: number;
}

interface CostChartProps {
  data: DailyData[];
  monthName: string;
}

export function CostChart({ data, monthName }: CostChartProps) {
  if (data.length === 0) {
    return (
      <div
        style={{
          padding: "32px 24px",
          borderRadius: T.radiusL,
          background: T.white,
          boxShadow: T.shadow,
          textAlign: "center",
          marginBottom: 28,
        }}
      >
        <div style={{ fontSize: 32, marginBottom: 12 }}>📊</div>
        <p
          style={{
            fontSize: 15,
            fontWeight: 600,
            color: T.sub,
            margin: "0 0 6px",
          }}
        >
          이번 달 사용 기록이 없습니다
        </p>
        <p style={{ fontSize: 13, color: T.dimLight, margin: 0 }}>
          API 사용 후 일별 비용이 표시됩니다
        </p>
      </div>
    );
  }

  const maxCost = Math.max(...data.map((d) => d.cost_usd), 0.01);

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
          <BarIcon />
        </div>
        <span style={{ fontSize: 16, fontWeight: 700, color: T.text }}>
          {monthName} 일별 비용
        </span>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "flex-end",
          gap: 4,
          height: 120,
          padding: "0 4px",
        }}
      >
        {data.map((d) => {
          const height = Math.max((d.cost_usd / maxCost) * 100, 4);
          const dayNum = new Date(d.date).getDate();
          return (
            <div
              key={d.date}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 4,
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  color: T.dim,
                  fontWeight: 600,
                  opacity: d.cost_usd > 0 ? 1 : 0,
                }}
              >
                ${d.cost_usd.toFixed(2)}
              </div>
              <div
                style={{
                  width: "100%",
                  maxWidth: 24,
                  height,
                  borderRadius: 4,
                  background:
                    d.cost_usd > 0
                      ? `linear-gradient(180deg, ${T.accent}, ${T.accentLight})`
                      : T.borderLight,
                  transition: "height 0.3s ease",
                }}
              />
              <div style={{ fontSize: 10, color: T.dimLight }}>{dayNum}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
