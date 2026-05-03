import type {
  Channel,
  DecisionType,
  PolicyRules,
  ReasonCode,
} from '@/lib/types';

export interface EngineProduct {
  sku: string;
  name: string;
  category: string;
  unitPriceEur: number;
  substitutionGroupId: string | null;
  isOtc: boolean;
  attributes: Record<string, unknown>;
}

export interface EngineNode {
  nodeId: string;
  nodeType: 'DC' | 'STORE';
  name: string;
  postcode: string;
  lat: number;
  lng: number;
  supportsShipFromStore: boolean;
  supportsClickCollect: boolean;
}

export interface EngineInventoryRow {
  nodeId: string;
  sku: string;
  availableQty: number;
  status: 'IN_STOCK' | 'LOW' | 'OUT' | 'UNKNOWN';
  snapshotAt: string;
}

export interface EngineOrderLine {
  orderLineId: string;
  sku: string;
  qty: number;
  unitPriceEur: number;
  category: string;
  doNotSubstitute: boolean;
}

export interface EngineOrder {
  orderId: string;
  externalOrderRef: string;
  channel: Channel;
  preferredNodeId: string;
  customerPostcode: string | null;
  slaPromisedAt: string | null;
  lines: EngineOrderLine[];
}

export interface EngineContext {
  order: EngineOrder;
  inventory: EngineInventoryRow[];
  products: EngineProduct[];
  nodes: EngineNode[];
  policy: PolicyRules;
  now: Date;
}

export type LineActionType =
  | 'KEEP'
  | 'SUBSTITUTE'
  | 'ROUTE'
  | 'DELAY'
  | 'CANCEL';

export interface LineAction {
  orderLineId: string;
  sku: string;
  action: LineActionType;
  fromNodeId?: string;
  toNodeId?: string;
  substituteSku?: string;
  substituteName?: string;
  marginImpactEur: number;
  notes?: string;
  reasons: ReasonCode[];
}

export interface OrderStrategy {
  decisionType: DecisionType;
  label: string;
  lineActions: LineAction[];
  fulfilmentNodes: string[];
  splitShipmentCount: number;
  marginImpactEur: number;
  expectedSlaAt: string | null;
  feasible: boolean;
  infeasibleReason?: string;
  reasons: ReasonCode[];
}
