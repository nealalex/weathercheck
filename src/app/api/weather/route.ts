import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rateLimit";
import { assessDrivingConditions } from "@/lib/weatherCodes";
import type {
  CurrentWeather,
  DailyForecastItem,
  HourlyForecastItem,
  WeatherResponse,
} from "@/lib/types";

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
});

interface OpenMeteoPayload {
  latitude: number;
  longitude: number;
  elevation?: number;
  timezone?: string;
  current?: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    dew_point_2m: number;
    pressure_msl: number;
    wind_speed_10m: number;
    wind_gusts_10m: number;
    wind_direction_10m: number;
    precipitation: number;
    snowfall: number;
    cloud_cover: number;
    weather_code: number;
    is_day: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    precipitation: number[];
    snowfall: number[];
    wind_speed_10m: number[];
    wind_gusts_10m: number[];
    visibility: number[];
    freezing_level_height: number[];
    pressure_msl: number[];
    uv_index: number[];
    weather_code: number[];
  };
  daily?: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    precipitation_sum: number[];
    snowfall_sum: number[];
    wind_gusts_10m_max: number[];
    weather_code: number[];
    sunrise: string[];
    sunset: string[];
  };
}

export async function GET(req: NextRequest) {
  const rl = checkRateLimit(req, "weather", 90, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many weather requests. Please try again in a moment." },
      { status: 429 }
    );
  }

  const parsed = querySchema.safeParse({
    lat: req.nextUrl.searchParams.get("lat"),
    lon: req.nextUrl.searchParams.get("lon"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid latitude or longitude." },
      { status: 400 }
    );
  }

  const { lat, lon } = parsed.data;

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", lat.toFixed(5));
  url.searchParams.set("longitude", lon.toFixed(5));
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("past_hours", "12");
  url.searchParams.set("forecast_days", "7");
  url.searchParams.set(
    "current",
    [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "dew_point_2m",
      "pressure_msl",
      "wind_speed_10m",
      "wind_gusts_10m",
      "wind_direction_10m",
      "precipitation",
      "snowfall",
      "cloud_cover",
      "weather_code",
      "is_day",
    ].join(",")
  );
  url.searchParams.set(
    "hourly",
    [
      "temperature_2m",
      "precipitation_probability",
      "precipitation",
      "snowfall",
      "wind_speed_10m",
      "wind_gusts_10m",
      "visibility",
      "freezing_level_height",
      "pressure_msl",
      "uv_index",
      "weather_code",
    ].join(",")
  );
  url.searchParams.set(
    "daily",
    [
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_probability_max",
      "precipitation_sum",
      "snowfall_sum",
      "wind_gusts_10m_max",
      "weather_code",
      "sunrise",
      "sunset",
    ].join(",")
  );

  try {
    const res = await fetch(url.toString(), {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(9000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Weather service temporarily unavailable." },
        { status: 502 }
      );
    }

    const data = (await res.json()) as OpenMeteoPayload;
    if (!data.current || !data.hourly || !data.daily) {
      return NextResponse.json(
        { error: "Incomplete weather data received." },
        { status: 502 }
      );
    }

    const elevationM = typeof data.elevation === "number" ? data.elevation : 0;
    const curTimePrefix = data.current.time.slice(0, 13);
    let curHourIdx = data.hourly.time.findIndex((t) => t.startsWith(curTimePrefix));
    if (curHourIdx < 0) curHourIdx = Math.min(12, data.hourly.time.length - 1);

    // Pressure trend compared to 3 hours ago
    const prevIdx = Math.max(0, curHourIdx - 3);
    const pNow = data.current.pressure_msl;
    const pPrev = data.hourly.pressure_msl[prevIdx] ?? pNow;
    const pDelta = pNow - pPrev;
    const pressureTrend: CurrentWeather["pressureTrend"] =
      pDelta >= 1.2 ? "rising" : pDelta <= -1.2 ? "falling" : "steady";

    const visMeters = data.hourly.visibility[curHourIdx] ?? 16000;
    const freezingM = data.hourly.freezing_level_height[curHourIdx];
    const uvVal = data.hourly.uv_index[curHourIdx];

    const current: CurrentWeather = {
      time: data.current.time,
      temperatureC: data.current.temperature_2m,
      feelsLikeC: data.current.apparent_temperature,
      humidity: data.current.relative_humidity_2m,
      dewPointC: data.current.dew_point_2m,
      pressureHpa: pNow,
      pressureTrend,
      windSpeedKmh: data.current.wind_speed_10m,
      windGustsKmh: data.current.wind_gusts_10m,
      windDirectionDeg: data.current.wind_direction_10m,
      precipitationMm: data.current.precipitation,
      snowfallCm: data.current.snowfall,
      cloudCover: data.current.cloud_cover,
      visibilityKm: Math.round((visMeters / 1000) * 10) / 10,
      weatherCode: data.current.weather_code,
      isDay: data.current.is_day === 1,
      freezingLevelM: typeof freezingM === "number" ? freezingM : null,
      uvIndex: typeof uvVal === "number" ? uvVal : null,
    };

    const hourly: HourlyForecastItem[] = [];
    for (let i = curHourIdx; i < Math.min(curHourIdx + 24, data.hourly.time.length); i++) {
      hourly.push({
        time: data.hourly.time[i],
        temperatureC: data.hourly.temperature_2m[i],
        precipProb: data.hourly.precipitation_probability[i] ?? 0,
        precipitationMm: data.hourly.precipitation[i] ?? 0,
        snowfallCm: data.hourly.snowfall[i] ?? 0,
        windSpeedKmh: data.hourly.wind_speed_10m[i] ?? 0,
        windGustsKmh: data.hourly.wind_gusts_10m[i] ?? 0,
        visibilityKm: Math.round(((data.hourly.visibility[i] ?? 16000) / 1000) * 10) / 10,
        freezingLevelM: data.hourly.freezing_level_height[i] ?? null,
        weatherCode: data.hourly.weather_code[i] ?? 0,
      });
    }

    const pressureHistoryHpa: { time: string; pressureHpa: number }[] = [];
    const histStart = Math.max(0, curHourIdx - 12);
    for (let i = histStart; i <= curHourIdx; i++) {
      const p = data.hourly.pressure_msl[i];
      if (typeof p === "number") {
        pressureHistoryHpa.push({ time: data.hourly.time[i], pressureHpa: p });
      }
    }

    const dailyRaw = data.daily;
    const daily: DailyForecastItem[] = dailyRaw.time.map((date, idx) => ({
      date,
      tempMaxC: dailyRaw.temperature_2m_max[idx],
      tempMinC: dailyRaw.temperature_2m_min[idx],
      precipProbMax: dailyRaw.precipitation_probability_max[idx] ?? 0,
      precipitationSumMm: dailyRaw.precipitation_sum[idx] ?? 0,
      snowfallSumCm: dailyRaw.snowfall_sum[idx] ?? 0,
      windGustsMaxKmh: dailyRaw.wind_gusts_10m_max[idx] ?? 0,
      weatherCode: dailyRaw.weather_code[idx] ?? 0,
      sunrise: dailyRaw.sunrise[idx] ?? "",
      sunset: dailyRaw.sunset[idx] ?? "",
    }));

    const driving = assessDrivingConditions(current, elevationM);

    const payload: WeatherResponse = {
      lat,
      lon,
      elevationM: Math.round(elevationM),
      timezone: data.timezone ?? "UTC",
      fetchedAt: new Date().toISOString(),
      current,
      hourly,
      daily,
      driving,
      pressureHistoryHpa,
    };

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, max-age=180" },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch weather data." },
      { status: 502 }
    );
  }
}
