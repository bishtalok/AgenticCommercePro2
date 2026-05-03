import type { InventoryStatus } from '@/lib/types';

interface InvCell {
  nodeId: string;
  availableQty: number;
  status: InventoryStatus;
}

interface InventoryGridProps {
  sku: string;
  cells: InvCell[];
  preferredNodeId: string;
}

const INV_COLORS: Record<InventoryStatus, { bg: string; text: string; border: string }> = {
  IN_STOCK: { bg: 'rgba(16,185,129,0.1)',  text: '#6ee7b7', border: 'rgba(16,185,129,0.2)' },
  LOW:      { bg: 'rgba(245,158,11,0.1)',  text: '#fcd34d', border: 'rgba(245,158,11,0.2)' },
  OUT:      { bg: 'rgba(239,68,68,0.1)',   text: '#fca5a5', border: 'rgba(239,68,68,0.2)'  },
  UNKNOWN:  { bg: 'rgba(255,255,255,0.04)', text: '#9090b8', border: 'rgba(255,255,255,0.08)' },
};

const INV_LABELS: Record<InventoryStatus, string> = {
  IN_STOCK: 'In stock',
  LOW: 'Low',
  OUT: 'OOS',
  UNKNOWN: '?',
};

export default function InventoryGrid({ sku, cells, preferredNodeId }: InventoryGridProps) {
  if (cells.length === 0) {
    return (
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>No inventory data</span>
    );
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {cells.map((c) => {
        const isPref = c.nodeId === preferredNodeId;
        const colors = INV_COLORS[c.status] ?? INV_COLORS.UNKNOWN;
        return (
          <div
            key={`${sku}-${c.nodeId}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 8px',
              borderRadius: 6,
              background: isPref ? 'rgba(59,130,246,0.12)' : 'rgba(255,255,255,0.03)',
              border: isPref
                ? '1px solid rgba(59,130,246,0.3)'
                : '1px solid var(--border)',
            }}
          >
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.03em',
                color: isPref ? '#93c5fd' : 'var(--muted)',
              }}
            >
              {c.nodeId}
            </span>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--navy)' }}>
              {c.availableQty}
            </span>
            <span
              style={{
                fontSize: 9,
                fontWeight: 700,
                padding: '1px 5px',
                borderRadius: 4,
                background: colors.bg,
                color: colors.text,
                border: `1px solid ${colors.border}`,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              {INV_LABELS[c.status]}
            </span>
          </div>
        );
      })}
    </div>
  );
}
