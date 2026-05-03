import type { PolicyRules } from '@/lib/types';

export interface SeedProduct {
  sku: string;
  name: string;
  category: string;
  isOtc: boolean;
  unitPriceEur: number;
  substitutionGroupId: string | null;
  attributes: Record<string, unknown>;
}

export interface SeedNode {
  nodeId: string;
  nodeType: 'DC' | 'STORE';
  name: string;
  postcode: string;
  lat: number;
  lng: number;
  supportsShipFromStore: boolean;
  supportsClickCollect: boolean;
}

export interface SeedInventory {
  nodeId: string;
  sku: string;
  availableQty: number;
  status: 'IN_STOCK' | 'LOW' | 'OUT' | 'UNKNOWN';
}

export interface SeedOrderLine {
  sku: string;
  qty: number;
  unitPriceEur: number;
  category: string;
  doNotSubstitute: boolean;
}

export interface SeedOrder {
  externalOrderRef: string;
  channel: 'DELIVERY' | 'CLICK_COLLECT';
  preferredNodeId: string;
  customerPostcode: string;
  slaPromisedAt: string;
  lines: SeedOrderLine[];
  scenario: string;
}

export const SEED_PRODUCTS: SeedProduct[] = [
  {
    sku: 'OTC001',
    name: 'Cough Relief Syrup 200ml',
    category: 'OTC',
    isOtc: true,
    unitPriceEur: 9.99,
    substitutionGroupId: 'OTC-COUGH',
    attributes: { restricted: false },
  },
  {
    sku: 'OTC002',
    name: 'Cough Relief Tablets 24pk',
    category: 'OTC',
    isOtc: true,
    unitPriceEur: 8.49,
    substitutionGroupId: 'OTC-COUGH',
    attributes: { restricted: false },
  },
  {
    sku: 'OTC003',
    name: 'Ibuprofen 400mg 16pk',
    category: 'OTC',
    isOtc: true,
    unitPriceEur: 4.99,
    substitutionGroupId: 'OTC-PAIN',
    attributes: { restricted: true },
  },
  {
    sku: 'COS123',
    name: 'Hydrating Day Cream 50ml',
    category: 'COSMETICS',
    isOtc: false,
    unitPriceEur: 12.5,
    substitutionGroupId: 'COS-FACE-MOISTURISER',
    attributes: { fragranceFree: false },
  },
  {
    sku: 'COS124',
    name: 'Sensitive Day Cream 50ml',
    category: 'COSMETICS',
    isOtc: false,
    unitPriceEur: 11.99,
    substitutionGroupId: 'COS-FACE-MOISTURISER',
    attributes: { fragranceFree: true },
  },
  {
    sku: 'COS125',
    name: 'Anti-Age Day Cream 50ml',
    category: 'COSMETICS',
    isOtc: false,
    unitPriceEur: 18.99,
    substitutionGroupId: 'COS-FACE-MOISTURISER',
    attributes: { fragranceFree: false },
  },
  {
    sku: 'BAB001',
    name: 'Baby Wipes Sensitive 64pk',
    category: 'BABY',
    isOtc: false,
    unitPriceEur: 3.49,
    substitutionGroupId: 'BABY-WIPES',
    attributes: { fragranceFree: true },
  },
  {
    sku: 'BAB002',
    name: 'Baby Wipes Aloe 72pk',
    category: 'BABY',
    isOtc: false,
    unitPriceEur: 3.99,
    substitutionGroupId: 'BABY-WIPES',
    attributes: { fragranceFree: true },
  },
  {
    sku: 'FRG001',
    name: 'No7 Protect & Perfect Serum 30ml',
    category: 'PREMIUM_BEAUTY',
    isOtc: false,
    unitPriceEur: 27.0,
    substitutionGroupId: null,
    attributes: { restricted: false },
  },
  {
    sku: 'VIT001',
    name: 'Vitamin D3 1000IU 90 Tablets',
    category: 'VITAMINS',
    isOtc: false,
    unitPriceEur: 6.99,
    substitutionGroupId: 'VIT-D',
    attributes: { restricted: false },
  },
];

export const SEED_NODES: SeedNode[] = [
  {
    nodeId: 'DC-01',
    nodeType: 'DC',
    name: 'Dublin Distribution Centre',
    postcode: 'D12',
    lat: 53.3331,
    lng: -6.2489,
    supportsShipFromStore: false,
    supportsClickCollect: false,
  },
  {
    nodeId: 'STORE-11',
    nodeType: 'STORE',
    name: 'Boots Grafton Street',
    postcode: 'D02',
    lat: 53.3411,
    lng: -6.2603,
    supportsShipFromStore: true,
    supportsClickCollect: true,
  },
  {
    nodeId: 'STORE-17',
    nodeType: 'STORE',
    name: 'Boots Cork Patrick Street',
    postcode: 'T12',
    lat: 51.8969,
    lng: -8.4863,
    supportsShipFromStore: true,
    supportsClickCollect: true,
  },
  {
    nodeId: 'STORE-23',
    nodeType: 'STORE',
    name: 'Boots Galway Shop Street',
    postcode: 'H91',
    lat: 53.2724,
    lng: -9.0488,
    supportsShipFromStore: true,
    supportsClickCollect: false,
  },
  {
    nodeId: 'STORE-31',
    nodeType: 'STORE',
    name: 'Boots Limerick Cruises Street',
    postcode: 'V94',
    lat: 52.6638,
    lng: -8.6267,
    supportsShipFromStore: true,
    supportsClickCollect: true,
  },
  {
    nodeId: 'STORE-45',
    nodeType: 'STORE',
    name: 'Boots Waterford Barronstrand',
    postcode: 'X91',
    lat: 52.2593,
    lng: -7.1101,
    supportsShipFromStore: false,
    supportsClickCollect: true,
  },
];

export const SEED_INVENTORY_AT = '2026-05-01T08:00:00Z';

export const SEED_INVENTORY: SeedInventory[] = [
  { nodeId: 'DC-01', sku: 'OTC001', availableQty: 0, status: 'OUT' },
  { nodeId: 'DC-01', sku: 'OTC002', availableQty: 150, status: 'IN_STOCK' },
  { nodeId: 'DC-01', sku: 'OTC003', availableQty: 200, status: 'IN_STOCK' },
  { nodeId: 'DC-01', sku: 'COS123', availableQty: 0, status: 'OUT' },
  { nodeId: 'DC-01', sku: 'COS124', availableQty: 45, status: 'IN_STOCK' },
  { nodeId: 'DC-01', sku: 'COS125', availableQty: 30, status: 'IN_STOCK' },
  { nodeId: 'DC-01', sku: 'BAB001', availableQty: 0, status: 'OUT' },
  { nodeId: 'DC-01', sku: 'BAB002', availableQty: 80, status: 'IN_STOCK' },
  { nodeId: 'DC-01', sku: 'FRG001', availableQty: 0, status: 'OUT' },
  { nodeId: 'DC-01', sku: 'VIT001', availableQty: 5, status: 'LOW' },

  { nodeId: 'STORE-17', sku: 'OTC001', availableQty: 5, status: 'IN_STOCK' },
  { nodeId: 'STORE-17', sku: 'COS123', availableQty: 3, status: 'IN_STOCK' },
  { nodeId: 'STORE-17', sku: 'FRG001', availableQty: 2, status: 'LOW' },
  { nodeId: 'STORE-17', sku: 'BAB001', availableQty: 0, status: 'OUT' },

  { nodeId: 'STORE-11', sku: 'OTC001', availableQty: 12, status: 'IN_STOCK' },
  { nodeId: 'STORE-11', sku: 'COS123', availableQty: 0, status: 'OUT' },
  { nodeId: 'STORE-11', sku: 'COS124', availableQty: 8, status: 'IN_STOCK' },
  { nodeId: 'STORE-11', sku: 'BAB001', availableQty: 15, status: 'IN_STOCK' },
  { nodeId: 'STORE-11', sku: 'FRG001', availableQty: 0, status: 'OUT' },

  { nodeId: 'STORE-23', sku: 'OTC001', availableQty: 3, status: 'IN_STOCK' },
  { nodeId: 'STORE-23', sku: 'BAB001', availableQty: 8, status: 'IN_STOCK' },
  { nodeId: 'STORE-23', sku: 'FRG001', availableQty: 1, status: 'LOW' },
  { nodeId: 'STORE-23', sku: 'BAB002', availableQty: 10, status: 'IN_STOCK' },

  { nodeId: 'STORE-31', sku: 'COS123', availableQty: 6, status: 'IN_STOCK' },
  { nodeId: 'STORE-31', sku: 'FRG001', availableQty: 1, status: 'LOW' },
  { nodeId: 'STORE-31', sku: 'BAB001', availableQty: 4, status: 'IN_STOCK' },
  { nodeId: 'STORE-31', sku: 'OTC001', availableQty: 2, status: 'IN_STOCK' },
  { nodeId: 'STORE-31', sku: 'VIT001', availableQty: 12, status: 'IN_STOCK' },
];

export const SEED_ORDERS: SeedOrder[] = [
  {
    externalOrderRef: 'ROI-10001',
    channel: 'DELIVERY',
    preferredNodeId: 'DC-01',
    customerPostcode: 'T12',
    slaPromisedAt: '2026-05-03T12:00:00Z',
    lines: [
      {
        sku: 'OTC001',
        qty: 1,
        unitPriceEur: 9.99,
        category: 'OTC',
        doNotSubstitute: false,
      },
      {
        sku: 'COS123',
        qty: 1,
        unitPriceEur: 12.5,
        category: 'COSMETICS',
        doNotSubstitute: false,
      },
    ],
    scenario:
      'OTC out at DC, available at Cork store. Cosmetic out at DC, substitute COS124 available. → ROUTE_TO_STORE for OTC + SUBSTITUTE for cosmetic.',
  },
  {
    externalOrderRef: 'ROI-10002',
    channel: 'CLICK_COLLECT',
    preferredNodeId: 'STORE-11',
    customerPostcode: 'D02',
    slaPromisedAt: '2026-05-01T16:00:00Z',
    lines: [
      {
        sku: 'COS123',
        qty: 1,
        unitPriceEur: 12.5,
        category: 'COSMETICS',
        doNotSubstitute: false,
      },
    ],
    scenario:
      'Click & collect at Grafton St, COS123 out at that store. Substitute COS124 available at same store. → SUBSTITUTE.',
  },
  {
    externalOrderRef: 'ROI-10003',
    channel: 'DELIVERY',
    preferredNodeId: 'DC-01',
    customerPostcode: 'H91',
    slaPromisedAt: '2026-05-04T18:00:00Z',
    lines: [
      {
        sku: 'BAB001',
        qty: 2,
        unitPriceEur: 3.49,
        category: 'BABY',
        doNotSubstitute: false,
      },
      {
        sku: 'FRG001',
        qty: 1,
        unitPriceEur: 27.0,
        category: 'PREMIUM_BEAUTY',
        doNotSubstitute: true,
      },
    ],
    scenario:
      'Baby wipes out at DC (substitute BAB002 available). FRG001 is do-not-substitute and out at DC. → SPLIT fulfilment.',
  },
  {
    externalOrderRef: 'ROI-10004',
    channel: 'DELIVERY',
    preferredNodeId: 'DC-01',
    customerPostcode: 'X91',
    slaPromisedAt: '2026-05-02T10:00:00Z',
    lines: [
      {
        sku: 'FRG001',
        qty: 1,
        unitPriceEur: 27.0,
        category: 'PREMIUM_BEAUTY',
        doNotSubstitute: true,
      },
    ],
    scenario:
      'Premium serum out at DC, no substitute, no nearby store supports ship-from-store, SLA tight. → DELAY or CANCEL.',
  },
  {
    externalOrderRef: 'ROI-10005',
    channel: 'DELIVERY',
    preferredNodeId: 'DC-01',
    customerPostcode: 'V94',
    slaPromisedAt: '2026-05-05T18:00:00Z',
    lines: [
      {
        sku: 'OTC001',
        qty: 1,
        unitPriceEur: 9.99,
        category: 'OTC',
        doNotSubstitute: false,
      },
      {
        sku: 'BAB001',
        qty: 1,
        unitPriceEur: 3.49,
        category: 'BABY',
        doNotSubstitute: false,
      },
      {
        sku: 'VIT001',
        qty: 1,
        unitPriceEur: 6.99,
        category: 'VITAMINS',
        doNotSubstitute: false,
      },
    ],
    scenario:
      'Multi-line from Limerick. OTC and baby wipes out at DC. Local store has stock. → SPLIT.',
  },
];

export const SEED_POLICY: PolicyRules = {
  max_split_shipments: 2,
  store_search_radius_km: 20,
  margin_floor_eur: 1.5,
  priority_order: ['SAFETY', 'TRUST', 'SLA', 'MARGIN'],
  inventory_stale_threshold_min: 60,
  price_band_tolerance_pct: 10,
  fulfilment_costs: {
    dc_ship_eur: 2.5,
    store_ship_eur: 4.0,
    split_penalty_eur: 1.5,
    delay_penalty_eur: 0.5,
  },
  sla_defaults: {
    delivery_days: 3,
    click_collect_hours: 4,
  },
  allow_delay: true,
};
