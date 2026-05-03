export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Approximate ROI postcode → lat/lng map (Eircode routing keys for the demo).
// Limited to the postcodes used in the seed data — falls back to Dublin centre.
const POSTCODE_CENTROIDS: Record<string, { lat: number; lng: number }> = {
  D02: { lat: 53.3411, lng: -6.2603 },
  D12: { lat: 53.3331, lng: -6.2489 },
  T12: { lat: 51.8969, lng: -8.4863 },
  H91: { lat: 53.2724, lng: -9.0488 },
  V94: { lat: 52.6638, lng: -8.6267 },
  X91: { lat: 52.2593, lng: -7.1101 },
};

export function postcodeToLatLng(postcode: string | null | undefined): {
  lat: number;
  lng: number;
} {
  if (!postcode) return POSTCODE_CENTROIDS.D02;
  const key = postcode.trim().toUpperCase().slice(0, 3);
  return POSTCODE_CENTROIDS[key] ?? POSTCODE_CENTROIDS.D02;
}
