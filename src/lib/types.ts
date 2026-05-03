export type Role = 'OPS_ADMIN' | 'OPS_USER' | 'VIEWER' | 'AUDITOR';

export type Channel = 'DELIVERY' | 'CLICK_COLLECT';

export type OrderStatus =
  | 'NEW'
  | 'IMPACTED'
  | 'DECIDED'
  | 'APPROVED'
  | 'EXECUTED'
  | 'MANUAL_REVIEW'
  | 'CANCELLED';

export type OrderLineStatus = 'OK' | 'OOS' | 'SUBSTITUTED' | 'CANCELLED' | 'BACKORDERED';

export type NodeType = 'DC' | 'STORE';

export type InventoryStatus = 'IN_STOCK' | 'LOW' | 'OUT' | 'UNKNOWN';

export type DecisionType = 'SUBSTITUTE' | 'ROUTE_TO_STORE' | 'SPLIT' | 'DELAY' | 'CANCEL';

export type DecisionStatus =
  | 'RECOMMENDED'
  | 'APPROVED'
  | 'OVERRIDDEN'
  | 'EXECUTED'
  | 'FAILED';

export type AuditEventType =
  | 'OBSERVED'
  | 'RULE_APPLIED'
  | 'ALT_REJECTED'
  | 'DECISION_MADE'
  | 'EXECUTION_RESULT'
  | 'OVERRIDE';

export type PriorityDimension = 'SAFETY' | 'TRUST' | 'SLA' | 'MARGIN';

export interface PolicyRules {
  max_split_shipments: number;
  store_search_radius_km: number;
  margin_floor_eur: number;
  priority_order: PriorityDimension[];
  inventory_stale_threshold_min: number;
  price_band_tolerance_pct: number;
  fulfilment_costs: {
    dc_ship_eur: number;
    store_ship_eur: number;
    split_penalty_eur: number;
    delay_penalty_eur: number;
  };
  sla_defaults: {
    delivery_days: number;
    click_collect_hours: number;
  };
  allow_delay?: boolean;
}

export interface ReasonCode {
  code: string;
  detail: string;
}

export interface RejectedAlternative {
  option: string;
  decisionType: DecisionType;
  why: string;
  scores?: Partial<Record<PriorityDimension, number>>;
  marginImpactEur?: number;
}

export interface ExecutionPlanLine {
  orderLineId: string;
  sku: string;
  action: 'KEEP' | 'SUBSTITUTE' | 'ROUTE' | 'DELAY' | 'CANCEL';
  fromNodeId?: string;
  toNodeId?: string;
  substituteSku?: string;
  notes?: string;
}

export interface ExecutionPlan {
  summary: string;
  lines: ExecutionPlanLine[];
  fulfilmentNodes: string[];
  splitShipmentCount: number;
}

export interface DecisionScores {
  SAFETY: number;
  TRUST: number;
  SLA: number;
  MARGIN: number;
  weighted: number;
}

export interface DecisionResult {
  decisionType: DecisionType;
  executionPlan: ExecutionPlan;
  reasons: ReasonCode[];
  alternativesRejected: RejectedAlternative[];
  explanation: string;
  expectedSlaAt: string | null;
  estimatedMarginImpactEur: number;
  scores: DecisionScores;
  status: DecisionStatus;
}
