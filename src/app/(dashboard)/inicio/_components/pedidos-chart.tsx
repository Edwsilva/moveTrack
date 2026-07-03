"use client";

import { Pie, PieChart } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";

interface PedidosChartProps {
  data: {
    key: string;
    label: string;
    value: number;
    color: string;
  }[];
}

export function PedidosChart({ data }: PedidosChartProps) {
  const chartConfig = data.reduce<ChartConfig>((acc, item) => {
    acc[item.key] = { label: item.label, color: item.color };
    return acc;
  }, {});

  const chartData = data.map((item) => ({
    name: item.key,
    value: item.value,
    fill: `var(--color-${item.key})`,
  }));

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <ChartContainer config={chartConfig} className="h-[160px] w-full">
        <PieChart margin={{ top: 24, right: 24, bottom: 0, left: 24 }}>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            outerRadius={48}
            label={({ percent }) => `${((percent ?? 0) * 100).toFixed(1)}%`}
            labelLine={false}
          />
          <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        </PieChart>
      </ChartContainer>

      <div className="flex flex-wrap justify-center gap-x-4 gap-y-2">
        {data.map((item) => (
          <div key={item.key} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-sm text-muted-foreground">
              {item.label}{" "}
              <span className="font-medium text-foreground">{item.value}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
