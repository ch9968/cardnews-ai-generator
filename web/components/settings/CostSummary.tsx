import { T } from "@/lib/theme";
import { DollarIcon } from "@/components/icons";

interface CostSummaryProps {
  todayCost: number;
  monthCost: number;
  monthName: string;
}

export function CostSummary({
  todayCost,
  monthCost,
  monthName,
}: CostSummaryProps) {
  return (
    <div style={{ marginBottom: 28 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 14,
        }}
      >
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: 8,
            background: T.greenBg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: T.green,
          }}
        >
          <DollarIcon />
        </div>
        <span style={{ fontSize: 16, fontWeight: 700, color: T.text }}>
          API 비용
        </span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div
          style={{
            padding: "18px 20px",
            borderRadius: T.radiusL,
            background: T.white,
            boxShadow: T.shadow,
          }}
        >
          <div style={{ fontSize: 12, color: T.dim, marginBottom: 6 }}>
            오늘 사용 비용
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: T.text }}>
            ${todayCost.toFixed(2)}
          </div>
        </div>
        <div
          style={{
            padding: "18px 20px",
            borderRadius: T.radiusL,
            background: T.white,
            boxShadow: T.shadow,
          }}
        >
          <div style={{ fontSize: 12, color: T.dim, marginBottom: 6 }}>
            {monthName} 총 비용
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: T.accent }}>
            ${monthCost.toFixed(2)}
          </div>
        </div>
      </div>
    </div>
  );
}
