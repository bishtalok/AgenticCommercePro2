export default function TopBar() {
  return (
    <header
      style={{
        height: 52,
        background: 'rgba(10,10,20,0.92)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 24px',
        gap: 16,
        position: 'sticky',
        top: 0,
        zIndex: 30,
        flexShrink: 0,
      }}
    >
      <div style={{ flex: 1 }} />

      {/* Search */}
      <div style={{ position: 'relative' }}>
        <input
          type="search"
          placeholder="Search order ref or SKU…"
          style={{
            width: 280,
            padding: '6px 12px 6px 32px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid var(--border2)',
            borderRadius: 8,
            color: 'var(--muted)',
            fontSize: 12,
            outline: 'none',
            fontFamily: 'var(--font)',
          }}
        />
        <svg
          width="13"
          height="13"
          fill="none"
          viewBox="0 0 16 16"
          style={{
            position: 'absolute',
            left: 10,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)',
          }}
        >
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M11 11l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* Agentic Demo badge */}
      <div
        style={{
          padding: '4px 10px',
          borderRadius: 6,
          background: 'rgba(139,92,246,0.15)',
          border: '1px solid rgba(139,92,246,0.3)',
          fontSize: 10,
          fontWeight: 700,
          color: '#c4b5fd',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
        }}
      >
        Agentic Demo
      </div>
    </header>
  );
}
