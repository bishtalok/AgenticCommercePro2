import Badge, { BadgeVariant } from '@/components/shared/Badge';
import type {
  OrderStatus,
  DecisionType,
  DecisionStatus,
  InventoryStatus,
} from '@/lib/types';

const orderStatusMap: Record<OrderStatus, { variant: BadgeVariant; label: string }> = {
  NEW: { variant: 'gray', label: 'New' },
  IMPACTED: { variant: 'amber', label: '⚠ Impacted' },
  DECIDED: { variant: 'blue', label: 'Decided' },
  APPROVED: { variant: 'green', label: '✓ Approved' },
  EXECUTED: { variant: 'green', label: 'Executed' },
  MANUAL_REVIEW: { variant: 'purple', label: 'Manual' },
  CANCELLED: { variant: 'red', label: 'Cancelled' },
};

const decisionTypeMap: Record<DecisionType, { variant: BadgeVariant; label: string }> = {
  SUBSTITUTE: { variant: 'blue', label: 'Substitute' },
  ROUTE_TO_STORE: { variant: 'navy', label: 'Route to Store' },
  SPLIT: { variant: 'purple', label: 'Split' },
  DELAY: { variant: 'amber', label: 'Delay' },
  CANCEL: { variant: 'red', label: 'Cancel' },
};

const decisionStatusMap: Record<DecisionStatus, { variant: BadgeVariant; label: string }> = {
  RECOMMENDED: { variant: 'blue', label: 'Recommended' },
  APPROVED: { variant: 'green', label: '✓ Approved' },
  OVERRIDDEN: { variant: 'purple', label: 'Overridden' },
  EXECUTED: { variant: 'green', label: 'Executed' },
  FAILED: { variant: 'red', label: 'Failed' },
};

const inventoryStatusMap: Record<
  InventoryStatus,
  { variant: BadgeVariant; label: string }
> = {
  IN_STOCK: { variant: 'green', label: 'In stock' },
  LOW: { variant: 'amber', label: 'Low' },
  OUT: { variant: 'red', label: 'Out' },
  UNKNOWN: { variant: 'gray', label: 'Unknown' },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const m = orderStatusMap[status];
  return <Badge variant={m.variant}>{m.label}</Badge>;
}

export function DecisionTypeBadge({ type }: { type: DecisionType }) {
  const m = decisionTypeMap[type];
  return <Badge variant={m.variant}>{m.label}</Badge>;
}

export function DecisionStatusBadge({ status }: { status: DecisionStatus }) {
  const m = decisionStatusMap[status];
  return <Badge variant={m.variant}>{m.label}</Badge>;
}

export function InventoryStatusBadge({ status }: { status: InventoryStatus }) {
  const m = inventoryStatusMap[status];
  return <Badge variant={m.variant}>{m.label}</Badge>;
}

export function SlaRiskBadge({ risk }: { risk: 'HIGH' | 'MEDIUM' | 'LOW' }) {
  if (risk === 'HIGH') return <Badge variant="red">🔴 High</Badge>;
  if (risk === 'MEDIUM') return <Badge variant="amber">🟡 Medium</Badge>;
  return <Badge variant="green">🟢 Low</Badge>;
}

export function ChannelBadge({ channel }: { channel: 'DELIVERY' | 'CLICK_COLLECT' }) {
  return (
    <Badge variant={channel === 'DELIVERY' ? 'blue' : 'cyan'}>
      {channel === 'DELIVERY' ? 'Delivery' : 'Click & Collect'}
    </Badge>
  );
}
