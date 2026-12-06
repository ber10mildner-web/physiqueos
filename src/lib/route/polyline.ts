/** Decodes a Google encoded polyline (what Strava sends as map.summary_polyline) into [lat, lng] pairs. Pure (tested). */
export function decodePolyline(encoded: string): [number, number][] {
  const points: [number, number][] = [];
  let i = 0;
  let lat = 0;
  let lng = 0;
  const next = () => {
    let result = 0;
    let shift = 0;
    let b: number;
    do {
      if (i >= encoded.length) return null;
      b = encoded.charCodeAt(i++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (i < encoded.length) {
    const dLat = next();
    const dLng = next();
    if (dLat === null || dLng === null) break;
    lat += dLat;
    lng += dLng;
    points.push([lat / 1e5, lng / 1e5]);
  }
  return points;
}

/**
 * Projects lat/lng points into an SVG box (equirectangular, longitude scaled by
 * cos(latitude) so the route keeps its real shape), centred with padding.
 * Returns the SVG path data plus start and end points; null for fewer than 2 points.
 */
export function routePath(points: [number, number][], width: number, height: number, pad = 16) {
  if (points.length < 2) return null;
  const midLat = (points.reduce((s, p) => s + p[0], 0) / points.length) * (Math.PI / 180);
  const kx = Math.cos(midLat);
  const xs = points.map((p) => p[1] * kx);
  const ys = points.map((p) => -p[0]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX || 1e-9;
  const spanY = Math.max(...ys) - minY || 1e-9;
  const scale = Math.min((width - 2 * pad) / spanX, (height - 2 * pad) / spanY);
  const offX = (width - spanX * scale) / 2;
  const offY = (height - spanY * scale) / 2;
  const xy = xs.map((x, k) => [Math.round(((x - minX) * scale + offX) * 10) / 10, Math.round(((ys[k] - minY) * scale + offY) * 10) / 10] as const);
  const d = xy.map(([x, y], k) => `${k ? "L" : "M"}${x} ${y}`).join(" ");
  return { d, start: xy[0], end: xy[xy.length - 1] };
}

/** Encodes [lat, lng] pairs as a Google encoded polyline (5 decimals). Pure (tested). */
export function encodePolyline(points: [number, number][]): string {
  const enc = (v: number) => {
    let x = v < 0 ? ~(v << 1) : v << 1;
    let s = "";
    while (x >= 0x20) {
      s += String.fromCharCode((0x20 | (x & 0x1f)) + 63);
      x >>= 5;
    }
    return s + String.fromCharCode(x + 63);
  };
  let pLat = 0;
  let pLng = 0;
  let out = "";
  for (const [lat, lng] of points) {
    const a = Math.round(lat * 1e5);
    const b = Math.round(lng * 1e5);
    out += enc(a - pLat) + enc(b - pLng);
    pLat = a;
    pLng = b;
  }
  return out;
}

/** Keeps at most `max` points, evenly spaced, always including the first and last. */
export function thinPoints<T>(points: T[], max: number): T[] {
  if (points.length <= max) return points;
  const step = (points.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => points[Math.round(i * step)]);
}
