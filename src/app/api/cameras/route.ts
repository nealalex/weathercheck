import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { bearingCompass, haversineKm } from "@/lib/geo";
import { checkRateLimit } from "@/lib/rateLimit";
import type { CameraFeed, CamerasResponse } from "@/lib/types";

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().min(2).max(150).default(40),
});

interface DriveBcRaw {
  id: number;
  name?: string;
  caption?: string;
  links?: {
    imageDisplay?: string;
    replayTheDay?: string;
  };
  highway_display?: string;
  marked_stale?: boolean;
  is_on?: boolean;
  orientation?: string;
  elevation?: number | null;
  last_update_modified?: string;
  location?: {
    type?: string;
    coordinates?: [number, number];
  };
}

interface Ibi511IconItem {
  itemId: string;
  location: [number, number];
  title?: string;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const catalogCache = new Map<string, CacheEntry<unknown>>();
const tooltipCache = new Map<string, CacheEntry<{ name: string; imagePath: string }>>();

const PROVINCE_511_SOURCES: {
  source: CameraFeed["source"];
  host: string;
  bounds: { minLat: number; maxLat: number; minLon: number; maxLon: number };
}[] = [
  {
    source: "511 Alberta",
    host: "https://511.alberta.ca",
    bounds: { minLat: 48.5, maxLat: 60.5, minLon: -120.8, maxLon: -109.5 },
  },
  {
    source: "511 Ontario",
    host: "https://511on.ca",
    bounds: { minLat: 41.5, maxLat: 57.0, minLon: -95.5, maxLon: -74.0 },
  },
  {
    source: "511 Manitoba",
    host: "https://www.manitoba511.ca",
    bounds: { minLat: 48.5, maxLat: 60.5, minLon: -102.5, maxLon: -88.5 },
  },
  {
    source: "511 Nova Scotia",
    host: "https://511.novascotia.ca",
    bounds: { minLat: 43.2, maxLat: 47.2, minLon: -66.6, maxLon: -59.5 },
  },
  {
    source: "511 Yukon",
    host: "https://511yukon.ca",
    bounds: { minLat: 59.5, maxLat: 69.8, minLon: -141.5, maxLon: -123.5 },
  },
];

function inBounds(
  lat: number,
  lon: number,
  b: { minLat: number; maxLat: number; minLon: number; maxLon: number }
): boolean {
  return lat >= b.minLat && lat <= b.maxLat && lon >= b.minLon && lon <= b.maxLon;
}

async function getDriveBcCatalog(): Promise<DriveBcRaw[]> {
  const cached = catalogCache.get("drivebc");
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data as DriveBcRaw[];
  }
  const res = await fetch("https://www.drivebc.ca/api/webcams/", {
    signal: AbortSignal.timeout(8000),
    cache: "no-store",
  });
  if (!res.ok) return [];
  const raw = (await res.json()) as DriveBcRaw[];
  if (!Array.isArray(raw)) return [];
  catalogCache.set("drivebc", { data: raw, expiresAt: Date.now() + 10 * 60_000 });
  return raw;
}

async function fetchDriveBcNearby(
  lat: number,
  lon: number,
  radiusKm: number
): Promise<CameraFeed[]> {
  const catalog = await getDriveBcCatalog();
  const feeds: CameraFeed[] = [];
  for (const cam of catalog) {
    if (cam.is_on === false) continue;
    const coords = cam.location?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [camLon, camLat] = coords;
    const dist = haversineKm(lat, lon, camLat, camLon);
    if (dist > radiusKm) continue;
    const imgRel = cam.links?.imageDisplay;
    if (!imgRel || !imgRel.startsWith("/")) continue;

    feeds.push({
      id: `drivebc-${cam.id}`,
      name: cam.name?.trim() || `DriveBC Cam #${cam.id}`,
      description: cam.caption?.trim() || undefined,
      source: "DriveBC",
      lat: camLat,
      lon: camLon,
      distanceKm: dist,
      bearing: bearingCompass(lat, lon, camLat, camLon),
      orientation: cam.orientation || undefined,
      highway: cam.highway_display ? `Hwy ${cam.highway_display}` : undefined,
      elevationM: typeof cam.elevation === "number" ? cam.elevation : null,
      imageUrl: `https://www.drivebc.ca${imgRel}`,
      replayUrl: cam.links?.replayTheDay
        ? `https://www.drivebc.ca/mobile/pub/webcams/id/${cam.id}.html`
        : undefined,
      updatedAt: cam.last_update_modified || undefined,
      isStale: Boolean(cam.marked_stale),
    });
  }
  return feeds;
}

async function getIbi511Catalog(host: string): Promise<Ibi511IconItem[]> {
  const key = `511:${host}`;
  const cached = catalogCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data as Ibi511IconItem[];
  }
  const res = await fetch(`${host}/map/mapIcons/Cameras`, {
    signal: AbortSignal.timeout(7000),
    cache: "no-store",
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { item2?: Ibi511IconItem[] };
  const items = Array.isArray(data.item2) ? data.item2 : [];
  catalogCache.set(key, { data: items, expiresAt: Date.now() + 20 * 60_000 });
  return items;
}

async function fetchIbi511Tooltip(
  host: string,
  itemId: string
): Promise<{ name: string; imagePath: string } | null> {
  if (!/^\d+$/.test(itemId)) return null;
  const cacheKey = `${host}:${itemId}`;
  const cached = tooltipCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  try {
    const res = await fetch(`${host}/tooltip/Cameras/${itemId}`, {
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const html = await res.text();
    const titleMatch = html.match(/data-fs-title="([^"]+)"/);
    const imgMatch = html.match(/data-lazy="(\/map\/Cctv\/\d+[^"]*)"/);
    const strongMatch = html.match(/<strong>\s*([^<]{3,120})\s*<\/strong>/);

    const name = (titleMatch?.[1] || strongMatch?.[1] || `Highway Cam #${itemId}`)
      .replace(/&amp;/g, "&")
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .trim();
    const imagePath = imgMatch?.[1] || `/map/Cctv/${itemId}`;
    const result = { name, imagePath };
    tooltipCache.set(cacheKey, { data: result, expiresAt: Date.now() + 60 * 60_000 });
    return result;
  } catch {
    return null;
  }
}

async function fetchIbi511Nearby(
  source: CameraFeed["source"],
  host: string,
  lat: number,
  lon: number,
  radiusKm: number
): Promise<CameraFeed[]> {
  const catalog = await getIbi511Catalog(host);
  const candidates = catalog
    .filter((item) => Array.isArray(item.location) && item.location.length >= 2)
    .map((item) => ({
      item,
      dist: haversineKm(lat, lon, item.location[0], item.location[1]),
    }))
    .filter((c) => c.dist <= radiusKm)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 10);

  const enriched = await Promise.all(
    candidates.map(async ({ item, dist }) => {
      const tip = await fetchIbi511Tooltip(host, String(item.itemId));
      const imagePath = tip?.imagePath ?? `/map/Cctv/${item.itemId}`;
      const sep = imagePath.includes("?") ? "&" : "?";
      const feed: CameraFeed = {
        id: `${source.toLowerCase().replace(/\s+/g, "-")}-${item.itemId}`,
        name: tip?.name || `${source} Cam #${item.itemId}`,
        source,
        lat: item.location[0],
        lon: item.location[1],
        distanceKm: dist,
        bearing: bearingCompass(lat, lon, item.location[0], item.location[1]),
        imageUrl: `${host}${imagePath}${sep}t=${Math.floor(Date.now() / 60000)}`,
      };
      return feed;
    })
  );

  return enriched;
}

async function fetchWindyNearby(
  lat: number,
  lon: number,
  radiusKm: number
): Promise<CameraFeed[]> {
  const apiKey = process.env.WINDY_WEBCAMS_API_KEY;
  if (!apiKey) return [];

  const url = new URL("https://api.windy.com/webcams/api/v3/webcams");
  url.searchParams.set("nearby", `${lat.toFixed(4)},${lon.toFixed(4)},${Math.min(radiusKm, 250)}`);
  url.searchParams.set("include", "images,location,urls");
  url.searchParams.set("limit", "12");

  const res = await fetch(url.toString(), {
    headers: { "x-windy-api-key": apiKey },
    signal: AbortSignal.timeout(7000),
    cache: "no-store",
  });
  if (!res.ok) return [];

  const json = (await res.json()) as {
    webcams?: Array<{
      webcamId: number;
      title?: string;
      lastUpdatedOn?: string;
      location?: { latitude: number; longitude: number; city?: string; region?: string };
      images?: { current?: { preview?: string } };
      urls?: { detail?: string };
    }>;
  };

  const out: CameraFeed[] = [];
  for (const w of json.webcams ?? []) {
    const wLat = w.location?.latitude;
    const wLon = w.location?.longitude;
    const preview = w.images?.current?.preview;
    if (typeof wLat !== "number" || typeof wLon !== "number" || !preview) continue;
    out.push({
      id: `windy-${w.webcamId}`,
      name: w.title || `Webcam #${w.webcamId}`,
      description: [w.location?.city, w.location?.region].filter(Boolean).join(", ") || undefined,
      source: "Windy",
      lat: wLat,
      lon: wLon,
      distanceKm: haversineKm(lat, lon, wLat, wLon),
      bearing: bearingCompass(lat, lon, wLat, wLon),
      imageUrl: preview,
      replayUrl: w.urls?.detail,
      updatedAt: w.lastUpdatedOn,
    });
  }
  return out;
}

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, "cameras", 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many camera requests. Please try again shortly." },
      { status: 429 }
    );
  }

  const parsed = querySchema.safeParse({
    lat: req.nextUrl.searchParams.get("lat"),
    lon: req.nextUrl.searchParams.get("lon"),
    radiusKm: req.nextUrl.searchParams.get("radiusKm") ?? 40,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid coordinates or radius." },
      { status: 400 }
    );
  }

  const { lat, lon, radiusKm } = parsed.data;
  const tasks: Promise<CameraFeed[]>[] = [];
  const sourcesChecked: string[] = [];

  // BC & border bounding box
  if (inBounds(lat, lon, { minLat: 47.8, maxLat: 60.5, minLon: -139.5, maxLon: -113.5 })) {
    sourcesChecked.push("DriveBC");
    tasks.push(fetchDriveBcNearby(lat, lon, radiusKm).catch(() => []));
  }

  // Provincial 511 feeds
  for (const prov of PROVINCE_511_SOURCES) {
    if (inBounds(lat, lon, prov.bounds)) {
      sourcesChecked.push(prov.source);
      tasks.push(fetchIbi511Nearby(prov.source, prov.host, lat, lon, radiusKm).catch(() => []));
    }
  }

  // Optional Windy Webcams global feed
  if (process.env.WINDY_WEBCAMS_API_KEY) {
    sourcesChecked.push("Windy");
    tasks.push(fetchWindyNearby(lat, lon, radiusKm).catch(() => []));
  }

  const results = await Promise.all(tasks);
  const cameras = results
    .flat()
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, 24);

  const response: CamerasResponse = {
    lat,
    lon,
    radiusKm,
    fetchedAt: new Date().toISOString(),
    sourcesChecked,
    cameras,
  };

  return NextResponse.json(response, {
    headers: { "Cache-Control": "public, max-age=120" },
  });
}
