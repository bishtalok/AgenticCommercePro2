interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export default function EmptyState({
  icon = '✨',
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div
      className="flex flex-col items-center justify-center text-center py-16 px-6"
      style={{ animation: 'fadeUp 0.3s ease' }}
    >
      <div
        className="flex items-center justify-center mb-4"
        style={{
          width: 60,
          height: 60,
          background: 'var(--sky)',
          borderRadius: 'var(--radius-lg)',
          fontSize: 28,
        }}
      >
        {icon}
      </div>
      <div className="text-[14px] font-bold mb-1" style={{ color: 'var(--navy)' }}>
        {title}
      </div>
      {description && (
        <div
          className="text-[12px] max-w-md"
          style={{ color: 'var(--muted)', lineHeight: 1.6 }}
        >
          {description}
        </div>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
