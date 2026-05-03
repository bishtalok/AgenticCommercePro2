import type { DecisionScores } from '@/lib/types';

const DIMS: Array<keyof Omit<DecisionScores, 'weighted'>> = ['SAFETY', 'TRUST', 'SLA', 'MARGIN'];

const CONFIG: Record<string, { color: string; glow: string }> = {
  SAFETY: { color: '#10b981', glow: 'rgba(16,185,129,0.5)' },
  TRUST:  { color: '#3b82f6', glow: 'rgba(59,130,246,0.5)'  },
  SLA:    { color: '#f59e0b', glow: 'rgba(245,158,11,0.5)'  },
  MARGIN: { color: '#8b5cf6', glow: 'rgba(139,92,246,0.5)'  },
};

export default function ScoreBreakdown({ scores }: { scores: DecisionScores }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {DIMS.map((d) => {
        const v = scores[d];
        const pct = Math.round(v * 100);
        const { color, glow } = CONFIG[d];
        return (
          <div key={d}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                }}
              >
                {d}
              </span>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: 'var(--navy)',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {pct}%
              </span>
            </div>
            <div
              style={{
                height: 4,
                background: 'rgba(255,255,255,0.07)',
                borderRadius: 4,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  borderRadius: 4,
                  background: `linear-gradient(90deg, ${color}, ${color}cc)`,
                  boxShadow: `0 0 8px ${glow}`,
                  transition: 'width 0.5s cubic-bezier(0.34,1.56,0.64,1)',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
