export function Card({
  children,
  className,
  glow = false,
}: {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
}) {
  return (
    <div
      className={className}
      style={{
        background: 'var(--surface2)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: glow ? 'var(--glow-blue)' : '0 2px 8px rgba(0,0,0,0.3)',
        transition: 'all 0.18s ease',
      }}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={className} style={{ padding: '20px 20px 0' }}>{children}</div>;
}

export function CardBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={className} style={{ padding: 20 }}>{children}</div>;
}

export function CardTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h3
      className={className}
      style={{ fontSize: 16, fontWeight: 700, color: 'var(--navy)', letterSpacing: '-0.01em' }}
    >
      {children}
    </h3>
  );
}
