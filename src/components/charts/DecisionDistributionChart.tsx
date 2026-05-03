'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const COLORS: Record<string, string> = {
  SUBSTITUTE: '#10b981',
  ROUTE_TO_STORE: '#3b82f6',
  SPLIT: '#8b5cf6',
  DELAY: '#f59e0b',
  CANCEL: '#ef4444',
  MANUAL_REVIEW: '#6060a0',
};

const LABELS: Record<string, string> = {
  SUBSTITUTE: 'Substitute',
  ROUTE_TO_STORE: 'Route',
  SPLIT: 'Split',
  DELAY: 'Delay',
  CANCEL: 'Cancel',
  MANUAL_REVIEW: 'Manual',
};

interface Props {
  data: Record<string, number>;
}

export default function DecisionDistributionChart({ data }: Props) {
  const chartData = Object.entries(data)
    .map(([key, value]) => ({ name: LABELS[key] ?? key, value, key }))
    .filter((d) => d.value > 0);

  if (chartData.length === 0) return null;

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={chartData} barCategoryGap="35%" margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: '#6060a0' }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          allowDecimals={false}
          tick={{ fontSize: 11, fill: '#6060a0' }}
          axisLine={false}
          tickLine={false}
          width={24}
        />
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
        />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} name="Orders">
          {chartData.map((entry) => (
            <Cell key={entry.key} fill={COLORS[entry.key] ?? '#3b82f6'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
