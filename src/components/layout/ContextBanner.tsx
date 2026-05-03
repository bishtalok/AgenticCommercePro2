export default function ContextBanner() {
  return (
    <div
      className="text-center text-[12px] font-medium border-b"
      style={{
        background: 'var(--sky)',
        borderColor: '#BFD7ED',
        color: 'var(--navy)',
        padding: '8px 16px',
      }}
    >
      Prototype — operating on demo data. No live orders or inventory.
    </div>
  );
}
