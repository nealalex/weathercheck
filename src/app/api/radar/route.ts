import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit } from "@/lib/rateLimit";
import type { RadarFrame, RadarResponse } from "@/lib/types";

interface RainViewerApiPayload {
  host: string;
  radar?: {
    past?: { time: number; path: string }[];
    nowcast?: { time: number; path: string }[];
  };
}

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, "radar", 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many radar requests." },
      { status: 429 }
    );
  }

  try {
    const res = await fetch("https://api.rainviewer.com/public/weather-maps.json", {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: "Radar service temporarily unavailable." },
        { status: 502 }
      );
    }
    const data = (await res.json()) as RainViewerApiPayload;
    const past: RadarFrame[] = (data.radar?.past ?? []).map((f) => ({
      time: f.time,
      path: f.path,
      kind: "past",
    }));
    const nowcast: RadarFrame[] = (data.radar?.nowcast ?? []).map((f) => ({
      time: f.time,
      path: f.path,
      kind: "nowcast",
    }));

    const payload: RadarResponse = {
      host: data.host || "https://tilecache.rainviewer.com",
      fetchedAt: new Date().toISOString(),
      frames: [...past.slice(-8), ...nowcast.slice(0, 4)],
    };

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, max-age=240" },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to load radar frames." },
      { status: 502 }
    );
  }
}
