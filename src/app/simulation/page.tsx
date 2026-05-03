import SimulationDashboard from '@/components/simulation/SimulationDashboard';

export default function SimulationPage() {
  return (
    <div className="max-w-7xl">
      <div className="mb-6">
        <h1
          className="font-extrabold"
          style={{ fontSize: 24, color: 'var(--navy)', letterSpacing: '-0.03em' }}
        >
          Simulation
        </h1>
        <p className="text-[13px]" style={{ color: 'var(--muted)' }}>
          Adjust policy parameters and run what-if scenarios against the current order set.
          Results are never written to the database.
        </p>
      </div>
      <SimulationDashboard />
    </div>
  );
}
