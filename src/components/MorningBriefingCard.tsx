"use client";

import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  Camera,
  ChevronRight,
  Edit3,
  Eye,
  GripVertical,
  Mountain,
  Pin,
  Wind,
} from "lucide-react";
import type {
  CameraFeed,
  Spot,
  TriggeredAlert,
  UnitSystem,
  WeatherResponse,
} from "@/lib/types";
import { degreesToCompass, formatCoord } from "@/lib/geo";
import {
  formatDistance,
  formatElevation,
  formatSpeed,
  formatTemp,
} from "@/lib/format";
import { describeWeatherCode } from "@/lib/weatherCodes";
import { WeatherIcon } from "./WeatherIcon";

interface MorningBriefingCardProps {
  spot: Spot;
  index: number;
  totalCount: number;
  weather?: WeatherResponse;
  cameras?: CameraFeed[];
  loading: boolean;
  alerts: TriggeredAlert[];
  units: UnitSystem;
  isDragging: boolean;
  isDragOver: boolean;
  onDragStart: (spotId: string) => void;
  onDragOver: (e: React.DragEvent, spotId: string) => void;
  onDragLeave: () => void;
  onDrop: (spotId: string) => void;
  onDragEnd: () => void;
  onMove: (spotId: string, direction: -1 | 1) => void;
  onSelectSpot: (spotId: string) => void;
  onEditSpot: (spot: Spot) => void;
  onEditAlerts: (spot: Spot) => void;
  onTogglePin: (spotId: string) => void;
  onInspectCamera: (cam: CameraFeed) => void;
}

export function MorningBriefingCard({
  spot,
  index,
  totalCount,
  weather,
  cameras = [],
  loading,
  alerts,
  units,
  isDragging,
  isDragOver,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
  onMove,
  onSelectSpot,
  onEditSpot,
  onEditAlerts,
  onTogglePin,
  onInspectCamera,
}: MorningBriefingCardProps) {
  const nearestCam = cameras[0];
  const driving = weather?.driving;
  const current = weather?.current;
  const codeInfo = current ? describeWeatherCode(current.weatherCode) : null;

  const drivingBadgeStyles =
    driving?.rating === "hazardous"
      ? "border-rose-500/40 bg-rose-500/15 text-rose-200"
      : driving?.rating === "caution"
        ? "border-amber-500/40 bg-amber-500/15 text-amber-200"
        : "border-emerald-500/35 bg-emerald-500/15 text-emerald-200";

  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", spot.id);
        onDragStart(spot.id);
      }}
      onDragOver={(e) => onDragOver(e, spot.id)}
      onDragLeave={onDragLeave}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(spot.id);
      }}
      onDragEnd={onDragEnd}
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-slate-900/90 shadow-lg transition ${
        isDragging
          ? "scale-[0.98] border-sky-400/60 opacity-50"
          : isDragOver
            ? "border-sky-400 ring-2 ring-sky-400/60"
            : "border-slate-800/90 hover:border-sky-500/40"
      }`}
    >
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2 px-4 pt-4 pb-2 sm:px-5">
        <div className="flex min-w-0 items-start gap-2">
          <div
            className="mt-0.5 flex shrink-0 cursor-grab items-center gap-0.5 rounded-lg p-1 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200 active:cursor-grabbing"
            title="Drag to reorder"
            aria-label="Drag to reorder"
          >
            <GripVertical className="h-4 w-4" />
          </div>
          <button
            type="button"
            onClick={() => onSelectSpot(spot.id)}
            className="min-w-0 text-left"
          >
            <h3 className="truncate text-lg font-semibold text-white group-hover:text-sky-300">
              {spot.name}
            </h3>
            <p className="mt-0.5 font-mono text-xs text-slate-400">
              {formatCoord(spot.lat, spot.lon)}
            </p>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => onMove(spot.id, -1)}
            disabled={index === 0}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200 disabled:opacity-25"
            title="Move earlier"
            aria-label="Move position earlier"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onMove(spot.id, 1)}
            disabled={index === totalCount - 1}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200 disabled:opacity-25"
            title="Move later"
            aria-label="Move position later"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onTogglePin(spot.id)}
            className={`rounded-lg p-1.5 transition ${
              spot.pinned
                ? "bg-sky-500/15 text-sky-400"
                : "text-slate-500 hover:bg-slate-800 hover:text-slate-200"
            }`}
            title={spot.pinned ? "Unpin position" : "Move to top"}
            aria-label={spot.pinned ? "Unpin position" : "Move to top"}
          >
            <Pin className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onEditAlerts(spot)}
            className={`rounded-lg p-1.5 transition ${
              alerts.length > 0
                ? "bg-amber-500/20 text-amber-300"
                : "text-slate-500 hover:bg-slate-800 hover:text-slate-200"
            }`}
            title="Configure watchdog alerts"
            aria-label="Configure watchdog alerts"
          >
            <Bell className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onEditSpot(spot)}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200"
            title="Edit position"
            aria-label="Edit position"
          >
            <Edit3 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Triggered Watchdog Alerts */}
      {alerts.length > 0 && (
        <div className="mx-5 mt-1 space-y-1">
          {alerts.map((a) => (
            <div
              key={a.ruleId}
              className="flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-200"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span className="truncate">{a.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main Weather Readout */}
      <button
        type="button"
        onClick={() => onSelectSpot(spot.id)}
        className="px-5 py-3 text-left"
      >
        {loading && !current ? (
          <div className="h-20 animate-pulse rounded-xl bg-slate-800/70" />
        ) : current && driving ? (
          <>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <WeatherIcon code={current.weatherCode} className="h-11 w-11" />
                <div>
                  <div className="text-4xl font-bold tracking-tight text-white">
                    {formatTemp(current.temperatureC, units)}
                  </div>
                  <div className="text-xs font-medium text-slate-400">
                    Feels {formatTemp(current.feelsLikeC, units)} · {codeInfo?.label}
                  </div>
                </div>
              </div>

              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-bold uppercase tracking-wide ${drivingBadgeStyles}`}
              >
                {driving.rating}
              </span>
            </div>

            {/* Quick Metric Pills */}
            <div className="mt-3.5 grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-slate-950/70 px-2.5 py-2">
                <div className="flex items-center gap-1 text-slate-400">
                  <Wind className="h-3.5 w-3.5 text-sky-400" /> Wind
                </div>
                <div className="mt-0.5 font-semibold text-slate-100">
                  {formatSpeed(current.windSpeedKmh, units)}{" "}
                  <span className="text-slate-400">
                    {degreesToCompass(current.windDirectionDeg)}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Gusts {formatSpeed(current.windGustsKmh, units)}
                </div>
              </div>

              <div className="rounded-xl bg-slate-950/70 px-2.5 py-2">
                <div className="flex items-center gap-1 text-slate-400">
                  <Eye className="h-3.5 w-3.5 text-emerald-400" /> Vis
                </div>
                <div className="mt-0.5 font-semibold text-slate-100">
                  {formatDistance(current.visibilityKm, units)}
                </div>
                <div className="text-[11px] capitalize text-slate-400">
                  {driving.visibilityStatus}
                </div>
              </div>

              <div className="rounded-xl bg-slate-950/70 px-2.5 py-2">
                <div className="flex items-center gap-1 text-slate-400">
                  <Mountain className="h-3.5 w-3.5 text-cyan-300" /> Frz Lvl
                </div>
                <div className="mt-0.5 font-semibold text-slate-100">
                  {driving.freezingLevelM !== null
                    ? formatElevation(driving.freezingLevelM, units)
                    : "—"}
                </div>
                <div className="text-[11px] text-slate-400">
                  Elev {formatElevation(driving.elevationM, units)}
                </div>
              </div>
            </div>
          </>
        ) : (
          <p className="py-4 text-sm text-slate-400">
            Unable to load weather right now. Tap to retry.
          </p>
        )}
      </button>

      {/* Nearest Live Camera Preview */}
      <div className="mt-auto border-t border-slate-800/80 bg-slate-950/50 p-3.5">
        {nearestCam ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => onInspectCamera(nearestCam)}
              className="relative block aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-800 bg-black text-left"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={nearestCam.imageUrl}
                alt={nearestCam.name}
                loading="lazy"
                className="h-full w-full object-cover transition duration-300 hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pt-6 pb-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-semibold text-white">
                    {nearestCam.name}
                  </span>
                  <span className="shrink-0 rounded bg-slate-900/80 px-1.5 py-0.5 text-[11px] text-sky-300">
                    {formatDistance(nearestCam.distanceKm, units)} {nearestCam.bearing}
                  </span>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectSpot(spot.id)}
              className="flex w-full items-center justify-between rounded-xl bg-slate-800/70 px-3 py-2 text-xs font-semibold text-sky-300 transition hover:bg-slate-800 hover:text-sky-200"
            >
              <span className="inline-flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5" />
                {cameras.length} nearby camera{cameras.length === 1 ? "" : "s"} &amp; radar map
              </span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onSelectSpot(spot.id)}
            className="flex w-full items-center justify-between rounded-xl bg-slate-800/60 px-3 py-2.5 text-xs font-semibold text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            <span className="inline-flex items-center gap-1.5">
              <Camera className="h-3.5 w-3.5 text-slate-400" />
              Open Radar Map &amp; Forecast
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </article>
  );
}
