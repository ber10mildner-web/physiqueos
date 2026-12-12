"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type DayPoint = { day: string; value: number };

const short = (d: string) => `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}.`;

/** One measure per day as thin bars with a hover tooltip. */
export function DayBars({ data, label, color = "var(--accent)" }: { data: DayPoint[]; label: string; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="h-48 w-full" role="img" aria-label={`${label}: höchstens ${max} pro Tag`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: -12 }} barCategoryGap={2}>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="0" />
          <XAxis dataKey="day" tickFormatter={short} tick={{ fill: "var(--faint)", fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis allowDecimals={false} tick={{ fill: "var(--faint)", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
          <Tooltip
            cursor={{ fill: "var(--surface-2)" }}
            contentStyle={{ background: "var(--surface-3)", border: "none", borderRadius: 12, color: "var(--text)", fontSize: 12 }}
            labelFormatter={(d) => new Date(`${d}T12:00:00`).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" })}
            formatter={(v) => [v, label]}
          />
          <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
