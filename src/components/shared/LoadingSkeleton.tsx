import { cn } from '@/lib/cn';

export interface SkeletonProps {
  className?: string;
  height?: number;
  width?: string | number;
}

export function Skeleton({ className, height = 16, width = '100%' }: SkeletonProps) {
  return (
    <div
      className={cn('shimmer', className)}
      style={{ height, width, borderRadius: 'var(--radius)' }}
    />
  );
}

export function SkeletonRows({ count = 6 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} style={{ opacity: 1 - i * 0.12 }}>
          <Skeleton height={48} />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCard({ height = 120 }: { height?: number }) {
  return (
    <div
      style={{
        background: 'var(--surface2)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        padding: 20,
      }}
    >
      <Skeleton height={14} width="40%" />
      <div className="mt-3">
        <Skeleton height={height - 60} />
      </div>
    </div>
  );
}
