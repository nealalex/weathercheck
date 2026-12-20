"use client";

import dynamic from "next/dynamic";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  Camera,
  Compass,
  Droplets,
  Edit3,
  Eye,
  Gauge,
  Mountain,
  RefreshCw,
  Snowflake,
  Sunrise,
  Sunset,
  Wind,
} from "lucide-react";
import type {
  CameraFeed,
  RadarResponse,
  Spot,
  TriggeredAlert,
  UnitSystem,
  WeatherResponse,
} from "@/lib/types";
import { degreesToCompass, formatCoord } from "@/lib/geo";
import {
  formatDayLabel,
  formatDistance,
  formatElevation,
  formatHourLabel,
  formatPrecip,
  formatPressure,
  formatRelativeTime,
  formatSnow,
  formatSpeed,
  formatTemp,
} from "@/lib/format";
import { describeWeatherCode } from "@/lib/weatherCodes";
import { WeatherIcon } from "./WeatherIcon";

const RadarCameraMap = dynamic(
  () => import("./RadarCameraMap").then((m) => m.RadarCameraMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-80 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-sm text-slate-400">
        Loading interactive radar map...
      </div>
    ),
  }
);

interface SpotDetailViewProps {
  spot: Spot;
  weather?: WeatherResponse;
  cameras: CameraFeed[];
  camerasSources: string[];
  radar: RadarResponse | null;
  loading: boolean;
  alerts: TriggeredAlert[];
  units: UnitSystem;
  onBack: () => void;
  onRefresh: () => void;
  onEditSpot: (spot: Spot) => void;
  onEditAlerts: (spot: Spot) => void;
  onInspectCamera: (cam: CameraFeed) => void;
}

export function SpotDetailView({
  spot,
  weather,
  cameras,
  camerasSources,
  radar,
  loading,
  alerts,
  units,
  onBack,
  onRefresh,
  onEditSpot,
  onEditAlerts,
  onInspectCamera,
}: SpotDetailViewProps) {
  const cur = weather?.current;
  const driving = weather?.driving;
  const today = weather?.daily[0];
  const codeInfo = cur ? describeWeatherCode(cur.weatherCode) : null;

  const drivingBannerColor =
    driving?.rating === "hazardous"
      ? "border-rose-500/40 bg-rose-500/10 text-rose-100"
      : driving?.rating === "caution"
        ? "border-amber-500/40 bg-amber-500/10 text-amber-100"
        : "border-emerald-500/35 bg-emerald-500/10 text-emerald-100";

  return (
    <div className="space-y-6">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" /> All Positions
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => onEditAlerts(spot)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-sm font-medium text-amber-200 transition hover:bg-amber-500/20"
          >
            <Bell className="h-4 w-4" /> Alerts ({spot.alertRules.filter((r) => r.enabled).length})
          </button>
          <button
            type="button"
            onClick={() => onEditSpot(spot)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
          >
            <Edit3 className="h-4 w-4" /> Edit Position
          </button>
        </div>
      </div>

      {/* Hero Weather Card */}
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-sky-950/40 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">{spot.name}</h2>
            <p className="mt-1 font-mono text-xs text-slate-400">
              {formatCoord(spot.lat, spot.lon)}
              {weather ? ` · Elev ${formatElevation(weather.elevationM, units)}` : ""}
              {weather ? ` · Updated ${formatRelativeTime(weather.fetchedAt)}` : ""}
            </p>
            {spot.notes && (
              <p className="mt-2 text-sm text-sky-200/85">{spot.notes}</p>
            )}
          </div>

          {cur && (
            <div className="flex items-center gap-4">
              <WeatherIcon code={cur.weatherCode} className="h-14 w-14" />
              <div className="text-right">
                <div className="text-5xl font-bold tracking-tight text-white">
                  {formatTemp(cur.temperatureC, units)}
                </div>
                <div className="text-sm text-slate-300">
                  Feels {formatTemp(cur.feelsLikeC, units)} · {codeInfo?.label}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Triggered Watchdog Alerts */}
        {alerts.length > 0 && (
          <div className="mt-4 space-y-2">
            {alerts.map((a) => (
              <div
                key={a.ruleId}
                className="flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-100"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                <span>Watchdog Alert: {a.message}</span>
              </div>
            ))}
          </div>
        )}

        {/* Current Stats Grid */}
        {cur && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Wind className="h-3.5 w-3.5 text-sky-400" /> Wind / Gusts
              </div>
              <div className="mt-1 text-base font-bold text-white">
                {formatSpeed(cur.windSpeedKmh, units)} {degreesToCompass(cur.windDirectionDeg)}
              </div>
              <div className="text-xs text-slate-400">
                Gusts {formatSpeed(cur.windGustsKmh, units)}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Gauge className="h-3.5 w-3.5 text-indigo-400" /> Barometer
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-base font-bold text-white">
                {formatPressure(cur.pressureHpa, units)}
                {cur.pressureTrend === "rising" ? (
                  <ArrowUp className="h-4 w-4 text-emerald-400" />
                ) : cur.pressureTrend === "falling" ? (
                  <ArrowDown className="h-4 w-4 text-amber-400" />
                ) : (
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                )}
              </div>
              <div className="text-xs capitalize text-slate-400">{cur.pressureTrend}</div>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Eye className="h-3.5 w-3.5 text-emerald-400" /> Visibility
              </div>
              <div className="mt-1 text-base font-bold text-white">
                {formatDistance(cur.visibilityKm, units)}
              </div>
              <div className="text-xs text-slate-400">Cloud {cur.cloudCover}%</div>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Droplets className="h-3.5 w-3.5 text-cyan-400" /> Humidity
              </div>
              <div className="mt-1 text-base font-bold text-white">{cur.humidity}%</div>
              <div className="text-xs text-slate-400">
                Dew pt {formatTemp(cur.dewPointC, units)}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Snowflake className="h-3.5 w-3.5 text-cyan-200" /> Precip / Snow
              </div>
              <div className="mt-1 text-base font-bold text-white">
                {cur.snowfallCm > 0
                  ? `${formatSnow(cur.snowfallCm, units)}/h`
                  : `${formatPrecip(cur.precipitationMm, units)}/h`}
              </div>
              <div className="text-xs text-slate-400">
                {cur.snowfallCm > 0 ? "Active snow" : "Current rate"}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <Sunrise className="h-3.5 w-3.5 text-amber-400" /> Sun
              </div>
              <div className="mt-1 text-sm font-bold text-white">
                {today?.sunrise ? today.sunrise.slice(11, 16) : "—"}
              </div>
              <div className="flex items-center gap-1 text-xs text-slate-400">
                <Sunset className="h-3 w-3 text-orange-400" />
                {today?.sunset ? today.sunset.slice(11, 16) : "—"}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Mountain & Driving Conditions Panel */}
      {driving && (
        <section className={`rounded-2xl border p-5 ${drivingBannerColor}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Mountain className="h-5 w-5" />
              <h3 className="text-base font-bold">
                Mountain &amp; Driving Conditions —{" "}
                <span className="uppercase">{driving.rating}</span>
              </h3>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-semibold">
              <span className="rounded-full bg-slate-950/50 px-3 py-1">
                Freezing Level:{" "}
                {driving.freezingLevelM !== null
                  ? formatElevation(driving.freezingLevelM, units)
                  : "N/A"}
              </span>
              <span className="rounded-full bg-slate-950/50 px-3 py-1 capitalize">
                Ice Risk: {driving.iceRisk}
              </span>
              <span className="rounded-full bg-slate-950/50 px-3 py-1 capitalize">
                Snow: {driving.snowRisk}
              </span>
            </div>
          </div>
          <p className="mt-2 text-sm opacity-90">{driving.summary}</p>
          {driving.factors.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm opacity-95">
              {driving.factors.map((f, idx) => (
                <li key={idx}>{f}</li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Interactive Radar + Camera Map */}
      <RadarCameraMap
        spot={spot}
        cameras={cameras}
        radar={radar}
        units={units}
        onSelectCamera={onInspectCamera}
      />

      {/* Nearby Traffic & Open Cameras Grid */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-semibold text-white">
              <Camera className="h-5 w-5 text-sky-400" />
              Nearby Traffic &amp; Open Cameras ({cameras.length})
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Within {formatDistance(spot.radiusKm, units)}
              {camerasSources.length > 0 ? ` · Sources: ${camerasSources.join(", ")}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onEditSpot(spot)}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Adjust Radius / Add Custom Cam
          </button>
        </div>

        {cameras.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
            No public highway cameras found within {formatDistance(spot.radiusKm, units)}.
            Try increasing the search radius in <strong>Edit Position</strong>, pinning a custom
            camera URL, or adding a free <code>WINDY_WEBCAMS_API_KEY</code> in <code>.env.local</code>.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cameras.map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => onInspectCamera(cam)}
                className="group overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-left transition hover:border-sky-500/50"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-black">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={cam.imageUrl}
                    alt={cam.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                  <div className="absolute top-2 left-2 flex items-center gap-1.5">
                    <span className="rounded bg-slate-950/80 px-2 py-0.5 text-[11px] font-semibold text-sky-300 backdrop-blur-sm">
                      {cam.source}
                    </span>
                    {cam.highway && (
                      <span className="rounded bg-slate-950/80 px-2 py-0.5 text-[11px] font-medium text-slate-200 backdrop-blur-sm">
                        {cam.highway}
                      </span>
                    )}
                  </div>
                  <span className="absolute right-2 bottom-2 rounded bg-slate-950/80 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                    {formatDistance(cam.distanceKm, units)} {cam.bearing}
                  </span>
                </div>
                <div className="p-3">
                  <div className="truncate text-sm font-semibold text-white group-hover:text-sky-300">
                    {cam.name}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      {cam.orientation ? (
                        <>
                          <Compass className="h-3 w-3 text-sky-400" /> {cam.orientation}
                        </>
                      ) : (
                        "Tap to enlarge"
                      )}
                    </span>
                    <span>{formatRelativeTime(cam.updatedAt)}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* 24-Hour Hourly Strip */}
      {weather && weather.hourly.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="text-base font-semibold text-white">Next 24 Hours</h3>
          <div className="thin-scroll mt-3 flex gap-2.5 overflow-x-auto pb-2">
            {weather.hourly.map((h) => (
              <div
                key={h.time}
                className="flex w-24 shrink-0 flex-col items-center rounded-xl border border-slate-800/80 bg-slate-950/70 px-2.5 py-3 text-center"
              >
                <span className="text-xs font-medium text-slate-400">
                  {formatHourLabel(h.time)}
                </span>
                <WeatherIcon code={h.weatherCode} className="my-2 h-6 w-6" />
                <span className="text-base font-bold text-white">
                  {formatTemp(h.temperatureC, units)}
                </span>
                <span className="mt-1 text-[11px] text-sky-300">
                  {h.precipProb > 0 ? `${h.precipProb}% precip` : "Dry"}
                </span>
                <span className="mt-0.5 text-[11px] text-slate-400">
                  {formatSpeed(h.windGustsKmh, units)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 7-Day Outlook */}
      {weather && weather.daily.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h3 className="text-base font-semibold text-white">7-Day Outlook</h3>
          <div className="mt-3 divide-y divide-slate-800/80">
            {weather.daily.map((d, idx) => (
              <div
                key={d.date}
                className="grid grid-cols-12 items-center gap-2 py-2.5 text-sm"
              >
                <div className="col-span-4 font-medium text-slate-200 sm:col-span-3">
                  {formatDayLabel(d.date, idx)}
                </div>
                <div className="col-span-2 flex items-center gap-2 sm:col-span-3">
                  <WeatherIcon code={d.weatherCode} className="h-5 w-5 shrink-0" />
                  <span className="hidden truncate text-xs text-slate-400 sm:inline">
                    {describeWeatherCode(d.weatherCode).label}
                  </span>
                </div>
                <div className="col-span-3 text-xs text-sky-300 sm:col-span-3">
                  {d.snowfallSumCm >= 0.5
                    ? `${formatSnow(d.snowfallSumCm, units)} snow`
                    : d.precipProbMax > 0
                      ? `${d.precipProbMax}% precip`
                      : "Clear"}
                </div>
                <div className="col-span-3 text-right font-semibold sm:col-span-3">
                  <span className="text-white">{formatTemp(d.tempMaxC, units)}</span>
                  <span className="ml-2 text-slate-400">{formatTemp(d.tempMinC, units)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
