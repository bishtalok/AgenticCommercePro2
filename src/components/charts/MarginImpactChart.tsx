'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from 'recharts';

interface Props {
  data: Array<{ ref: string; margin: number }>;
}

export default function MarginImpactChart({ data }: Props) {
  if (data.length === 0) return null;

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={data} barCategoryGap="35%" margin={{ top: 4, right: 4, left: -4, bottom: 0 }}>
        <XAxis
          dataKey="ref"
          tick={{ fontSize: 11, fill: '#6060a0' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#6060a0' }}
          axisLine={false}
          tickLine={false}
          width={44}
          tickFormatter={(v: number) => `€${v.toFixed(1)}`}
        />
        <ReferenceLine y={0} stroke="rgba(255,255,255,0.15)" />
        <Tooltip
          contentStyle={{
            fontSize: 12,
            borderRadius: 8,
            background: '#181836',
            border: '1px solid rgba(255,255,255,0.12)',
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
            color: '#f0f0ff',
          }}
          cursor={{ fill: 'rgba(255,255,255,0.03)' }}
          formatter={(v: number) => [`€${v.toFixed(2)}`, 'Margin Impact']}
        />
        <Bar dataKey="margin" radius={[4, 4, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.margin >= 0 ? '#10b981' : '#ef4444'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
