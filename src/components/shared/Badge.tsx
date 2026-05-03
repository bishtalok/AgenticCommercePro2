export type BadgeVariant =
  | 'blue'
  | 'green'
  | 'amber'
  | 'red'
  | 'gray'
  | 'navy'
  | 'purple'
  | 'cyan';

const COLORS: Record<BadgeVariant, { bg: string; text: string; border: string }> = {
  blue:   { bg: 'rgba(59,130,246,0.15)',  text: '#93c5fd', border: 'rgba(59,130,246,0.25)' },
  navy:   { bg: 'rgba(59,130,246,0.2)',   text: '#bfdbfe', border: 'rgba(59,130,246,0.35)' },
  green:  { bg: 'rgba(16,185,129,0.15)',  text: '#6ee7b7', border: 'rgba(16,185,129,0.25)' },
  amber:  { bg: 'rgba(245,158,11,0.15)',  text: '#fcd34d', border: 'rgba(245,158,11,0.25)' },
  red:    { bg: 'rgba(239,68,68,0.15)',   text: '#fca5a5', border: 'rgba(239,68,68,0.25)'  },
  purple: { bg: 'rgba(139,92,246,0.15)',  text: '#c4b5fd', border: 'rgba(139,92,246,0.25)' },
  cyan:   { bg: 'rgba(6,182,212,0.15)',   text: '#67e8f9', border: 'rgba(6,182,212,0.25)'  },
  gray:   { bg: 'rgba(255,255,255,0.06)', text: '#9090b8', border: 'rgba(255,255,255,0.1)' },
};

export interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
  uppercase?: boolean;
}

export default function Badge({ variant = 'gray', children, uppercase = true }: BadgeProps) {
  const c = COLORS[variant] ?? COLORS.gray;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        padding: '2px 8px',
        borderRadius: 20,
        background: c.bg,
        color: c.text,
        border: `1px solid ${c.border}`,
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: uppercase ? '0.06em' : '0.01em',
        textTransform: uppercase ? 'uppercase' : 'none',
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
}
