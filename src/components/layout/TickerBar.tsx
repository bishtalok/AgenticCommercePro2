const ITEMS = [
  'ROI-10001 → ROUTE TO STORE executed · STR-Cork · +€3.00',
  'ROI-10002 → SUBSTITUTE approved · SKU-COS124 · −€0.51',
  'ROI-10003 → ROUTE TO STORE recommended · STR-Galway · +€3.00',
  'ROI-10004 → DELAY recommended · Waterford backorder · +€0.00',
  'ROI-10005 → ROUTE TO STORE recommended · STR-Limerick · +€3.00',
  'Agent evaluated 5 orders · avg 240ms · P95 < 500ms',
  'Policy v1 active · margin floor €1.50 · radius 20km',
  'OOS impact rate: 62% of order lines · auto-resolution: 80%',
];

// Duplicate for seamless loop
const ALL = [...ITEMS, ...ITEMS];

export default function TickerBar() {
  return (
    <div
      style={{
        height: 28,
        background: 'rgba(59,130,246,0.06)',
        borderBottom: '1px solid rgba(59,130,246,0.12)',
        overflow: 'hidden',
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        flexShrink: 0,
      }}
    >
      {/* Left fade */}
      <div style={{
        position: 'absolute',
        left: 0,
        width: 60,
        height: '100%',
        background: 'linear-gradient(90deg, rgba(10,10,20,0.95), transparent)',
        zIndex: 2,
        pointerEvents: 'none',
      }} />

      <div
        style={{
          display: 'flex',
          gap: 0,
          animation: 'ticker 40s linear infinite',
          whiteSpace: 'nowrap',
        }}
      >
        {ALL.map((t, i) => (
          <span
            key={i}
            style={{
              fontSize: 10,
              fontWeight: 500,
              color: 'var(--muted)',
              padding: '0 24px',
              borderRight: '1px solid var(--border)',
            }}
          >
            <span style={{ color: '#60a5fa', marginRight: 6 }}>◆</span>
            {t}
          </span>
        ))}
      </div>

      {/* Right fade */}
      <div style={{
        position: 'absolute',
        right: 0,
        width: 60,
        height: '100%',
        background: 'linear-gradient(270deg, rgba(10,10,20,0.95), transparent)',
        zIndex: 2,
        pointerEvents: 'none',
      }} />
    </div>
  );
}
