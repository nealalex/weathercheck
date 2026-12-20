const EARTH_RADIUS_KM = 6371;

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

const COMPASS_POINTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

export function degreesToCompass(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const idx = Math.round(normalized / 45) % 8;
  return COMPASS_POINTS[idx];
}

export function bearingCompass(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): string {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return degreesToCompass(toDeg(Math.atan2(y, x)));
}

/**
 * Parses flexible coordinate inputs:
 * - Decimal: "51.1784, -115.5708" or "51.1784 -115.5708"
 * - Google Maps URL: ".../@51.1784,-115.5708,12z" or "?q=51.1784,-115.5708"
 * - Apple Maps URL: "...?ll=51.1784,-115.5708" or "coordinate=51.1784,-115.5708"
 * - DMS: 51°10'42"N 115°34'15"W
 */
export function parseCoordinateInput(
  raw: string
): { lat: number; lon: number } | null {
  const text = raw.trim();
  if (!text) return null;

  // 1. Check URL query / @lat,lon patterns
  const urlMatch = text.match(
    /(?:@|[?&](?:ll|q|coordinate)=)(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/i
  );
  if (urlMatch) {
    const lat = Number(urlMatch[1]);
    const lon = Number(urlMatch[2]);
    if (isValidLatLon(lat, lon)) return { lat: roundCoord(lat), lon: roundCoord(lon) };
  }

  // 2. Check DMS format e.g. 51°10'42"N 115°34'15"W
  const dmsRegex =
    /(\d{1,3})[°\s]+(\d{1,2})['′\s]+(\d{1,2}(?:\.\d+)?)?["″]?\s*([NS])[\s,]+(\d{1,3})[°\s]+(\d{1,2})['′\s]+(\d{1,2}(?:\.\d+)?)?["″]?\s*([EW])/i;
  const dmsMatch = text.match(dmsRegex);
  if (dmsMatch) {
    let lat =
      Number(dmsMatch[1]) +
      Number(dmsMatch[2]) / 60 +
      Number(dmsMatch[3] || 0) / 3600;
    if (dmsMatch[4].toUpperCase() === "S") lat = -lat;
    let lon =
      Number(dmsMatch[5]) +
      Number(dmsMatch[6]) / 60 +
      Number(dmsMatch[7] || 0) / 3600;
    if (dmsMatch[8].toUpperCase() === "W") lon = -lon;
    if (isValidLatLon(lat, lon)) return { lat: roundCoord(lat), lon: roundCoord(lon) };
  }

  // 3. Check plain decimal pair
  const decMatch = text.match(
    /^(-?\d{1,2}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)$/
  );
  if (decMatch) {
    const lat = Number(decMatch[1]);
    const lon = Number(decMatch[2]);
    if (isValidLatLon(lat, lon)) return { lat: roundCoord(lat), lon: roundCoord(lon) };
  }

  return null;
}

export function isValidLatLon(lat: number, lon: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

export function roundCoord(val: number): number {
  return Math.round(val * 100000) / 100000;
}

export function formatCoord(lat: number, lon: number): string {
  const latDir = lat >= 0 ? "N" : "S";
  const lonDir = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lon).toFixed(4)}° ${lonDir}`;
}
