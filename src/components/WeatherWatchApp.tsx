"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CloudSun,
  Download,
  Plus,
  RefreshCw,
  Smartphone,
  Upload,
} from "lucide-react";
import { z } from "zod";
import type {
  AlertRule,
  CameraFeed,
  CamerasResponse,
  RadarResponse,
  Spot,
  UnitSystem,
  WeatherResponse,
} from "@/lib/types";
import { DEFAULT_SPOTS, NORTHERN_BC_SPOTS } from "@/lib/presets";
import { evaluateAlerts } from "@/lib/format";
import { MorningBriefingCard } from "./MorningBriefingCard";
import { SpotDetailView } from "./SpotDetailView";
import { SpotModal } from "./SpotModal";
import { AlertRulesModal } from "./AlertRulesModal";
import { CameraLightbox } from "./CameraLightbox";

const SPOTS_STORAGE_KEY = "weatherwatch_spots_v1";
const UNITS_STORAGE_KEY = "weatherwatch_units_v1";
const NBC_SEEDED_KEY = "weatherwatch_nbc_seeded_v1";

const importedSpotSchema = z.array(
  z.object({
    id: z.string().min(1).max(100),
    name: z.string().min(1).max(120),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    radiusKm: z.number().min(2).max(150),
    notes: z.string().max(300).optional(),
    pinned: z.boolean().optional(),
    alertRules: z
      .array(
        z.object({
          id: z.string(),
          metric: z.enum([
            "temp_below",
            "temp_above",
            "wind_gust_above",
            "visibility_below",
            "snow_above",
          ]),
          threshold: z.number(),
          enabled: z.boolean(),
        })
      )
      .default([]),
    customCameras: z
      .array(
        z.object({
          id: z.string(),
          name: z.string().min(1).max(120),
          imageUrl: z.string().url().startsWith("https://"),
          orientation: z.string().optional(),
        })
      )
      .default([]),
  })
);

export function WeatherWatchApp() {
  const [spots, setSpots] = useState<Spot[]>(DEFAULT_SPOTS);
  const [hydrated, setHydrated] = useState(false);
  const [units, setUnits] = useState<UnitSystem>("metric");
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);

  const [weatherBySpot, setWeatherBySpot] = useState<Record<string, WeatherResponse>>({});
  const [camerasBySpot, setCamerasBySpot] = useState<Record<string, CamerasResponse>>({});
  const [loadingBySpot, setLoadingBySpot] = useState<Record<string, boolean>>({});
  const [radar, setRadar] = useState<RadarResponse | null>(null);

  const [spotModalOpen, setSpotModalOpen] = useState(false);
  const [editingSpot, setEditingSpot] = useState<Spot | null>(null);
  const [alertModalSpot, setAlertModalSpot] = useState<Spot | null>(null);
  const [activeCamera, setActiveCamera] = useState<CameraFeed | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load persisted spots & units
  useEffect(() => {
    try {
      const savedSpots = window.localStorage.getItem(SPOTS_STORAGE_KEY);
      const nbcSeeded = window.localStorage.getItem(NBC_SEEDED_KEY) === "1";
      if (savedSpots) {
        const parsed = importedSpotSchema.safeParse(JSON.parse(savedSpots));
        if (parsed.success && parsed.data.length > 0) {
          let loaded = parsed.data;
          if (!nbcSeeded) {
            const existingIds = new Set(loaded.map((s) => s.id));
            const missingNbc = NORTHERN_BC_SPOTS.filter((s) => !existingIds.has(s.id));
            if (missingNbc.length > 0) {
              loaded = [...missingNbc, ...loaded];
            }
            window.localStorage.setItem(NBC_SEEDED_KEY, "1");
          }
          setSpots(loaded);
        }
      } else {
        window.localStorage.setItem(NBC_SEEDED_KEY, "1");
      }
      const savedUnits = window.localStorage.getItem(UNITS_STORAGE_KEY);
      if (savedUnits === "metric" || savedUnits === "imperial") {
        setUnits(savedUnits);
      }
    } catch {
      // Fallback to default spots if storage is corrupted
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(SPOTS_STORAGE_KEY, JSON.stringify(spots));
    } catch {
      // Ignore quota errors
    }
  }, [spots, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(UNITS_STORAGE_KEY, units);
    } catch {
      // Ignore
    }
  }, [units, hydrated]);

  const fetchRadar = useCallback(async () => {
    try {
      const res = await fetch("/api/radar");
      if (res.ok) {
        const data = (await res.json()) as RadarResponse;
        setRadar(data);
      }
    } catch {
      // Non-fatal
    }
  }, []);

  const fetchSpotData = useCallback(async (spot: Spot) => {
    setLoadingBySpot((prev) => ({ ...prev, [spot.id]: true }));
    try {
      const [wRes, cRes] = await Promise.all([
        fetch(`/api/weather?lat=${spot.lat}&lon=${spot.lon}`),
        fetch(
          `/api/cameras?lat=${spot.lat}&lon=${spot.lon}&radiusKm=${spot.radiusKm}`
        ),
      ]);
      if (wRes.ok) {
        const wData = (await wRes.json()) as WeatherResponse;
        setWeatherBySpot((prev) => ({ ...prev, [spot.id]: wData }));
      }
      if (cRes.ok) {
        const cData = (await cRes.json()) as CamerasResponse;
        setCamerasBySpot((prev) => ({ ...prev, [spot.id]: cData }));
      }
    } catch {
      // Non-fatal; card keeps cached/fallback state
    } finally {
      setLoadingBySpot((prev) => ({ ...prev, [spot.id]: false }));
    }
  }, []);

  const refreshAll = useCallback(() => {
    fetchRadar();
    spots.forEach((s) => {
      void fetchSpotData(s);
    });
  }, [spots, fetchRadar, fetchSpotData]);

  // Initial load after hydration
  useEffect(() => {
    if (!hydrated) return;
    refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const mergedCamerasForSpot = useCallback(
    (spot: Spot): CameraFeed[] => {
      const custom: CameraFeed[] = (spot.customCameras ?? []).map((cc) => ({
        id: cc.id,
        name: cc.name,
        source: "Custom",
        lat: spot.lat,
        lon: spot.lon,
        distanceKm: 0,
        bearing: "HERE",
        orientation: cc.orientation,
        imageUrl: cc.imageUrl,
      }));
      const fetched = camerasBySpot[spot.id]?.cameras ?? [];
      return [...custom, ...fetched];
    },
    [camerasBySpot]
  );

  const allTriggeredAlerts = useMemo(() => {
    return spots.flatMap((s) => evaluateAlerts(s, weatherBySpot[s.id], units));
  }, [spots, weatherBySpot, units]);

  const selectedSpot = spots.find((s) => s.id === selectedSpotId) ?? null;

  function handleSaveSpot(saved: Spot) {
    setSpots((prev) => {
      const exists = prev.some((s) => s.id === saved.id);
      return exists ? prev.map((s) => (s.id === saved.id ? saved : s)) : [saved, ...prev];
    });
    setSpotModalOpen(false);
    setEditingSpot(null);
    void fetchSpotData(saved);
  }

  function handleDeleteSpot(spotId: string) {
    setSpots((prev) => prev.filter((s) => s.id !== spotId));
    if (selectedSpotId === spotId) setSelectedSpotId(null);
    setSpotModalOpen(false);
    setEditingSpot(null);
  }

  function handleTogglePin(spotId: string) {
    setSpots((prev) => {
      const target = prev.find((s) => s.id === spotId);
      if (!target) return prev;
      const nextPinned = !target.pinned;
      const updated = prev.map((s) =>
        s.id === spotId ? { ...s, pinned: nextPinned } : s
      );
      if (nextPinned) {
        const moved = updated.find((s) => s.id === spotId)!;
        return [moved, ...updated.filter((s) => s.id !== spotId)];
      }
      return updated;
    });
  }

  function handleReorderSpot(fromId: string, toId: string) {
    if (fromId === toId) return;
    setSpots((prev) => {
      const fromIdx = prev.findIndex((s) => s.id === fromId);
      const toIdx = prev.findIndex((s) => s.id === toId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
  }

  function handleMoveSpot(spotId: string, direction: -1 | 1) {
    setSpots((prev) => {
      const idx = prev.findIndex((s) => s.id === spotId);
      const targetIdx = idx + direction;
      if (idx < 0 || targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  }

  function handleSaveAlertRules(spotId: string, rules: AlertRule[]) {
    setSpots((prev) =>
      prev.map((s) => (s.id === spotId ? { ...s, alertRules: rules } : s))
    );
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(spots, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "weatherwatch-positions.json";
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage("Exported positions backup.");
    window.setTimeout(() => setStatusMessage(null), 3500);
  }

  function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      setStatusMessage("Backup file is too large (max 1 MB).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = importedSpotSchema.safeParse(JSON.parse(String(reader.result)));
        if (!parsed.success || parsed.data.length === 0) {
          setStatusMessage("Invalid positions backup file.");
          return;
        }
        setSpots(parsed.data);
        parsed.data.forEach((s) => void fetchSpotData(s));
        setStatusMessage(`Imported ${parsed.data.length} positions.`);
      } catch {
        setStatusMessage("Could not parse backup file.");
      }
      window.setTimeout(() => setStatusMessage(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  const anyLoading = Object.values(loadingBySpot).some(Boolean);

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100">
      {/* Top Sticky Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070d19]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setSelectedSpotId(null)}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md">
              <CloudSun className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight text-white sm:text-lg">
                WeatherWatch
              </h1>
              <p className="text-[11px] text-slate-400">
                Canadian Positions · Live Traffic Cams · Radar
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {/* Unit Toggle */}
            <div
              className="flex rounded-xl border border-slate-800 bg-slate-900 p-0.5 text-xs font-semibold"
              role="group"
              aria-label="Measurement units"
            >
              <button
                type="button"
                onClick={() => setUnits("metric")}
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  units === "metric"
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                °C / km
              </button>
              <button
                type="button"
                onClick={() => setUnits("imperial")}
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  units === "imperial"
                    ? "bg-sky-500 text-slate-950"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                °F / mi
              </button>
            </div>

            <button
              type="button"
              onClick={refreshAll}
              disabled={anyLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 disabled:opacity-50"
              title="Refresh all weather and camera feeds"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${anyLoading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingSpot(null);
                setSpotModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-sm transition hover:bg-sky-400 sm:text-sm"
            >
              <Plus className="h-4 w-4" /> Add Position
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {statusMessage && (
          <div className="mb-4 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-sm text-sky-200">
            {statusMessage}
          </div>
        )}

        {selectedSpot ? (
          <SpotDetailView
            spot={selectedSpot}
            weather={weatherBySpot[selectedSpot.id]}
            cameras={mergedCamerasForSpot(selectedSpot)}
            camerasSources={camerasBySpot[selectedSpot.id]?.sourcesChecked ?? []}
            radar={radar}
            loading={Boolean(loadingBySpot[selectedSpot.id])}
            alerts={evaluateAlerts(selectedSpot, weatherBySpot[selectedSpot.id], units)}
            units={units}
            onBack={() => setSelectedSpotId(null)}
            onRefresh={() => {
              void fetchRadar();
              void fetchSpotData(selectedSpot);
            }}
            onEditSpot={(s) => {
              setEditingSpot(s);
              setSpotModalOpen(true);
            }}
            onEditAlerts={(s) => setAlertModalSpot(s)}
            onInspectCamera={(c) => setActiveCamera(c)}
          />
        ) : (
          <div className="space-y-6">
            {/* Morning Briefing Header & Global Alerts */}
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-white">Morning Briefing</h2>
                <p className="mt-0.5 text-sm text-slate-400">
                  Live weather, mountain driving conditions, and nearest highway camera. Drag cards (or tap arrows) to adjust order.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" /> Backup
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  <Upload className="h-3.5 w-3.5" /> Import
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </div>
            </div>

            {allTriggeredAlerts.length > 0 && (
              <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-200">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  {allTriggeredAlerts.length} Active Watchdog Alert
                  {allTriggeredAlerts.length === 1 ? "" : "s"}
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {allTriggeredAlerts.map((a) => (
                    <button
                      key={`${a.spotId}-${a.ruleId}`}
                      type="button"
                      onClick={() => setSelectedSpotId(a.spotId)}
                      className="rounded-lg border border-amber-500/30 bg-slate-950/60 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-slate-900"
                    >
                      <strong>{a.spotName}:</strong> {a.message}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Wall Grid */}
            {sortedSpots.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 p-10 text-center">
                <p className="text-base font-semibold text-white">No positions saved yet</p>
                <p className="mt-1 text-sm text-slate-400">
                  Add any latitude &amp; longitude (or paste an Apple/Google Maps link) to monitor live weather and nearby traffic cams.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingSpot(null);
                    setSpotModalOpen(true);
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-sky-400"
                >
                  <Plus className="h-4 w-4" /> Add First Position
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-2">
                {spots.map((spot, idx) => (
                  <MorningBriefingCard
                    key={spot.id}
                    spot={spot}
                    index={idx}
                    totalCount={spots.length}
                    weather={weatherBySpot[spot.id]}
                    cameras={mergedCamerasForSpot(spot)}
                    loading={Boolean(loadingBySpot[spot.id])}
                    alerts={evaluateAlerts(spot, weatherBySpot[spot.id], units)}
                    units={units}
                    isDragging={draggingId === spot.id}
                    isDragOver={dragOverId === spot.id && draggingId !== spot.id}
                    onDragStart={(id) => setDraggingId(id)}
                    onDragOver={(e, id) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (dragOverId !== id) setDragOverId(id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === spot.id) setDragOverId(null);
                    }}
                    onDrop={(targetId) => {
                      if (draggingId) handleReorderSpot(draggingId, targetId);
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverId(null);
                    }}
                    onMove={handleMoveSpot}
                    onSelectSpot={(id) => setSelectedSpotId(id)}
                    onEditSpot={(s) => {
                      setEditingSpot(s);
                      setSpotModalOpen(true);
                    }}
                    onEditAlerts={(s) => setAlertModalSpot(s)}
                    onTogglePin={handleTogglePin}
                    onInspectCamera={(cam) => setActiveCamera(cam)}
                  />
                ))}
              </div>
            )}

            {/* iPhone / Mac PWA Tip Footer */}
            <footer className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/70 bg-slate-900/40 px-4 py-3 text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 shrink-0 text-sky-400" />
                <span>
                  <strong className="text-slate-200">Tip for iPhone &amp; Mac:</strong> In Safari,
                  tap <em>Share → Add to Home Screen</em> (iPhone) or <em>File → Add to Dock</em>{" "}
                  (Mac) to run WeatherWatch as a standalone app.
                </span>
              </div>
              <span>Weather: Open-Meteo · Radar: RainViewer · Cams: DriveBC &amp; Provincial 511</span>
            </footer>
          </div>
        )}
      </main>

      {/* Modals */}
      <SpotModal
        open={spotModalOpen}
        initialSpot={editingSpot}
        onClose={() => {
          setSpotModalOpen(false);
          setEditingSpot(null);
        }}
        onSave={handleSaveSpot}
        onDelete={handleDeleteSpot}
      />

      <AlertRulesModal
        spot={alertModalSpot}
        units={units}
        onClose={() => setAlertModalSpot(null)}
        onSaveRules={handleSaveAlertRules}
      />

      <CameraLightbox
        camera={activeCamera}
        units={units}
        onClose={() => setActiveCamera(null)}
      />
    </div>
  );
}
