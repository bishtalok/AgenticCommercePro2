'use client';

import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Card, CardBody } from '@/components/shared/Card';
import Btn from '@/components/shared/Btn';
import { DecisionTypeBadge } from '@/components/orders/StatusBadge';
import type { DecisionType } from '@/lib/types';

interface SimSummary {
  totalOrders: number;
  cancelRatePct: number;
  manualReviewRatePct: number;
  storeUtilisationRatePct: number;
  avgMarginImpactEur: number;
}

interface SimResult {
  summary: SimSummary;
  distribution: Record<string, number>;
  perOrder: Array<{
    orderId: string;
    externalOrderRef: string;
    decisionType: string;
    marginImpactEur: number;
    explanation: string;
  }>;
}

const DIST_LABELS: Record<string, string> = {
  SUBSTITUTE: 'Substitute',
  ROUTE_TO_STORE: 'Route',
  SPLIT: 'Split',
  DELAY: 'Delay',
  CANCEL: 'Cancel',
  MANUAL_REVIEW: 'Manual',
};

async function fetchSim(override: Record<string, unknown>): Promise<SimResult> {
  const r = await fetch('/api/simulation', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ policyOverride: override }),
  });
  const j = await r.json();
  return j.data as SimResult;
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="mb-5">
      <div className="flex justify-between mb-1.5">
        <span className="text-[12px] font-semibold" style={{ color: 'var(--navy)' }}>
          {label}
        </span>
        <span className="text-[12px] font-bold" style={{ color: 'var(--blue)' }}>
          {format(value)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="sim-slider"
      />
      <div className="flex justify-between text-[10px] mt-1" style={{ color: 'var(--muted)' }}>
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  );
}

function DeltaCard({
  label,
  baseline,
  simulated,
  format,
  lowerIsBetter = false,
}: {
  label: string;
  baseline: number;
  simulated: number;
  format: (v: number) => string;
  lowerIsBetter?: boolean;
}) {
  const delta = simulated - baseline;
  const isNeutral = Math.abs(delta) < 0.01;
  const isGood = lowerIsBetter ? delta < 0 : delta > 0;
  const color = isNeutral ? 'var(--muted)' : isGood ? 'var(--green)' : 'var(--red)';
  const arrow = isNeutral ? '→' : delta > 0 ? '↑' : '↓';
  const deltaStr = isNeutral
    ? 'No change'
    : `${delta > 0 ? '+' : ''}${format(delta)} vs baseline`;

  return (
    <Card>
      <CardBody>
        <div className="uppercase-label">{label}</div>
        <div
          className="font-extrabold mt-1"
          style={{ fontSize: 22, color: 'var(--navy)', letterSpacing: '-0.02em' }}
        >
          {format(simulated)}
        </div>
        <div className="text-[11px] mt-1 flex items-center gap-1" style={{ color }}>
          <span>{arrow}</span>
          <span>{deltaStr}</span>
        </div>
      </CardBody>
    </Card>
  );
}

function LoadingShimmer() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-5">
      <div className="shimmer rounded-xl" style={{ height: 480 }} />
      <div className="flex flex-col gap-5">
        <div className="shimmer rounded-xl" style={{ height: 120 }} />
        <div className="shimmer rounded-xl" style={{ height: 220 }} />
        <div className="shimmer rounded-xl" style={{ height: 180 }} />
      </div>
    </div>
  );
}

const DIST_ORDER = ['SUBSTITUTE', 'ROUTE_TO_STORE', 'SPLIT', 'DELAY', 'CANCEL'];

export default function SimulationDashboard() {
  const [marginFloor, setMarginFloor] = useState(1.5);
  const [storeRadius, setStoreRadius] = useState(20);
  const [maxSplits, setMaxSplits] = useState(2);
  const [priceBand, setPriceBand] = useState(10);
  const [allowDelay, setAllowDelay] = useState(true);

  const [baseline, setBaseline] = useState<SimResult | null>(null);
  const [simulated, setSimulated] = useState<SimResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialising, setInitialising] = useState(true);
  const [hasRunCustom, setHasRunCustom] = useState(false);

  useEffect(() => {
    fetchSim({})
      .then((r) => {
        setBaseline(r);
        setSimulated(r);
      })
      .catch(console.error)
      .finally(() => setInitialising(false));
  }, []);

  async function runSim() {
    if (!baseline) return;
    setLoading(true);
    try {
      const result = await fetchSim({
        margin_floor_eur: marginFloor,
        store_search_radius_km: storeRadius,
        max_split_shipments: maxSplits,
        price_band_tolerance_pct: priceBand,
        allow_delay: allowDelay,
      });
      setSimulated(result);
      setHasRunCustom(true);
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setMarginFloor(1.5);
    setStoreRadius(20);
    setMaxSplits(2);
    setPriceBand(10);
    setAllowDelay(true);
    setSimulated(baseline);
    setHasRunCustom(false);
  }

  const compData =
    baseline && simulated
      ? DIST_ORDER.map((k) => ({
          name: DIST_LABELS[k],
          Baseline: baseline.distribution[k] ?? 0,
          Simulated: simulated.distribution[k] ?? 0,
        }))
      : [];

  if (initialising) return <LoadingShimmer />;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-5">
      {/* LEFT — Controls */}
      <div>
        <Card>
          <CardBody>
            <div className="font-bold text-[14px] mb-1" style={{ color: 'var(--navy)' }}>
              Policy Controls
            </div>
            <p className="text-[12px] mb-5" style={{ color: 'var(--muted)' }}>
              Adjust parameters and run to see how outcomes shift — without affecting live orders.
            </p>

            <SliderRow
              label="Margin Floor"
              value={marginFloor}
              min={0}
              max={5}
              step={0.25}
              format={(v) => `€${v.toFixed(2)}`}
              onChange={setMarginFloor}
            />
            <SliderRow
              label="Store Search Radius"
              value={storeRadius}
              min={5}
              max={50}
              step={5}
              format={(v) => `${v} km`}
              onChange={setStoreRadius}
            />
            <SliderRow
              label="Price Band Tolerance"
              value={priceBand}
              min={5}
              max={30}
              step={5}
              format={(v) => `${v}%`}
              onChange={setPriceBand}
            />

            {/* Max Splits segmented control */}
            <div className="mb-5">
              <div className="text-[12px] font-semibold mb-2" style={{ color: 'var(--navy)' }}>
                Max Split Shipments
              </div>
              <div className="flex gap-2">
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setMaxSplits(n)}
                    className="flex-1 py-1.5 text-[13px] font-bold transition-all"
                    style={{
                      borderRadius: 'var(--radius)',
                      border: `1.5px solid ${maxSplits === n ? 'var(--blue)' : 'var(--border)'}`,
                      background: maxSplits === n ? 'rgba(59,130,246,0.15)' : 'var(--surface)',
                      color: maxSplits === n ? 'var(--blue)' : 'var(--muted)',
                    }}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* Allow delay toggle */}
            <div className="flex items-center justify-between mb-6">
              <span className="text-[12px] font-semibold" style={{ color: 'var(--navy)' }}>
                Allow Delay / Backorder
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={allowDelay}
                onClick={() => setAllowDelay((v) => !v)}
                style={{
                  width: 44,
                  height: 24,
                  borderRadius: 12,
                  background: allowDelay ? 'var(--blue)' : 'var(--border)',
                  position: 'relative',
                  transition: 'background 0.2s',
                  border: 'none',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    top: 3,
                    left: allowDelay ? 23 : 3,
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    background: '#e2e8f0',
                    transition: 'left 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                  }}
                />
              </button>
            </div>

            <Btn variant="primary" className="w-full" onClick={runSim} disabled={loading}>
              {loading ? 'Running…' : 'Run Simulation'}
            </Btn>

            {hasRunCustom && (
              <button
                type="button"
                onClick={reset}
                className="w-full mt-2 text-[12px] text-center py-1.5"
                style={{ color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer' }}
              >
                Reset to baseline
              </button>
            )}
          </CardBody>
        </Card>
      </div>

      {/* RIGHT — Results */}
      <div className="flex flex-col gap-5">
        {baseline && simulated && (
          <>
            {/* KPI Delta Cards */}
            <div>
              <div className="uppercase-label mb-3">
                {hasRunCustom ? 'Simulated vs Baseline' : 'Baseline — Current Policy'}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <DeltaCard
                  label="Cancel Rate"
                  baseline={baseline.summary.cancelRatePct}
                  simulated={simulated.summary.cancelRatePct}
                  format={(v) => `${v.toFixed(1)}%`}
                  lowerIsBetter
                />
                <DeltaCard
                  label="Manual Review"
                  baseline={baseline.summary.manualReviewRatePct}
                  simulated={simulated.summary.manualReviewRatePct}
                  format={(v) => `${v.toFixed(1)}%`}
                  lowerIsBetter
                />
                <DeltaCard
                  label="Store Utilisation"
                  baseline={baseline.summary.storeUtilisationRatePct}
                  simulated={simulated.summary.storeUtilisationRatePct}
                  format={(v) => `${v.toFixed(1)}%`}
                />
                <DeltaCard
                  label="Avg Margin Impact"
                  baseline={baseline.summary.avgMarginImpactEur}
                  simulated={simulated.summary.avgMarginImpactEur}
                  format={(v) => `€${v.toFixed(2)}`}
                />
              </div>
            </div>

            {/* Distribution comparison chart */}
            <Card>
              <CardBody>
                <div className="uppercase-label mb-3">Decision Distribution</div>
                <ResponsiveContainer width="100%" height={180}>
                  <BarChart
                    data={compData}
                    barCategoryGap="25%"
                    barGap={3}
                    margin={{ top: 4, right: 4, left: -8, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#71717A' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#71717A' }}
                      axisLine={false}
                      tickLine={false}
                      width={24}
                    />
                    <Tooltip
                      contentStyle={{
                        fontSize: 12,
                        borderRadius: 8,
                        background: 'var(--surface2)',
                        border: '1px solid var(--border2)',
                        boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
                        color: 'var(--navy)',
                      }}
                      cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                    />
                    {hasRunCustom && <Legend wrapperStyle={{ fontSize: 11 }} />}
                    <Bar dataKey="Baseline" fill="#4f6eb4" radius={[3, 3, 0, 0]} />
                    {hasRunCustom && (
                      <Bar dataKey="Simulated" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </CardBody>
            </Card>

            {/* Per-order projections table */}
            <Card>
              <CardBody>
                <div className="uppercase-label mb-3">Per-Order Projections</div>
                <table className="w-full">
                  <thead>
                    <tr>
                      {['Order', 'Decision', 'Margin Impact', 'Explanation'].map((h) => (
                        <th
                          key={h}
                          className="uppercase-label text-left pb-2 pr-4"
                          style={{ borderBottom: '1px solid var(--border)' }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {simulated.perOrder.map((row, i) => (
                      <tr
                        key={row.orderId}
                        style={{
                          borderBottom:
                            i < simulated.perOrder.length - 1 ? '1px solid var(--border)' : 'none',
                        }}
                      >
                        <td
                          className="py-2.5 pr-4 font-bold text-[13px]"
                          style={{ color: 'var(--navy)' }}
                        >
                          {row.externalOrderRef}
                        </td>
                        <td className="py-2.5 pr-4">
                          {row.decisionType === 'NO_ACTION' || row.decisionType === 'MANUAL_REVIEW' ? (
                            <span
                              className="text-[11px] font-bold uppercase tracking-[0.04em] px-2 py-0.5"
                              style={{
                                background: 'var(--surface)',
                                color: 'var(--muted)',
                                borderRadius: 'var(--radius-pill)',
                                border: '1px solid var(--border)',
                              }}
                            >
                              {row.decisionType.replace('_', ' ')}
                            </span>
                          ) : (
                            <DecisionTypeBadge type={row.decisionType as DecisionType} />
                          )}
                        </td>
                        <td
                          className="py-2.5 pr-4 font-medium text-[13px]"
                          style={{
                            color: row.marginImpactEur < 0 ? 'var(--red)' : 'var(--green)',
                          }}
                        >
                          €{row.marginImpactEur.toFixed(2)}
                        </td>
                        <td className="py-2.5 text-[12px]" style={{ color: 'var(--muted)' }}>
                          {row.explanation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardBody>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
