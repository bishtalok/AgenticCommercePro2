export function formatEur(n: number | null | undefined): string {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  const sign = n > 0 ? '+' : n < 0 ? '−' : '';
  return `${sign}€${Math.abs(n).toFixed(2)}`;
}

export function formatRelative(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return '—';
  const then = new Date(iso).getTime();
  const diffMs = now.getTime() - then;
  const past = diffMs >= 0;
  const abs = Math.abs(diffMs);
  const minutes = Math.round(abs / 60000);
  if (minutes < 1) return past ? 'just now' : 'in <1m';
  if (minutes < 60) return past ? `${minutes}m ago` : `in ${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return past ? `${hours}h ago` : `in ${hours}h`;
  const days = Math.round(hours / 24);
  return past ? `${days}d ago` : `in ${days}d`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleString('en-IE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function slaRiskFromTimestamps(
  promised: string | null | undefined,
  now: Date = new Date(),
): 'HIGH' | 'MEDIUM' | 'LOW' {
  if (!promised) return 'LOW';
  const ms = new Date(promised).getTime() - now.getTime();
  const hours = ms / 3600000;
  if (hours < 12) return 'HIGH';
  if (hours < 36) return 'MEDIUM';
  return 'LOW';
}
