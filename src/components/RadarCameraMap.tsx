"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { Pause, Play, Radio } from "lucide-react";
import type { CameraFeed, RadarResponse, Spot, UnitSystem } from "@/lib/types";
import { formatDistance } from "@/lib/format";

interface RadarCameraMapProps {
  spot: Spot;
  cameras: CameraFeed[];
  radar: RadarResponse | null;
  units: UnitSystem;
  onSelectCamera: (cam: CameraFeed) => void;
}

export function RadarCameraMap({
  spot,
  cameras,
  radar,
  units,
  onSelectCamera,
}: RadarCameraMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const radarLayerRef = useRef<L.TileLayer | null>(null);

  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [showRadar, setShowRadar] = useState(true);

  const frames = radar?.frames ?? [];
  const activeFrame = frames[frameIdx] ?? frames[frames.length - 1];

  // Reset frame index when radar frames load
  useEffect(() => {
    if (frames.length > 0) {
      setFrameIdx(Math.max(0, frames.length - 5));
    }
  }, [frames.length]);

  // Animate radar frames
  useEffect(() => {
    if (!playing || !showRadar || frames.length <= 1) return;
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frames.length);
    }, 750);
    return () => window.clearInterval(id);
  }, [playing, showRadar, frames.length]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [spot.lat, spot.lon],
      zoom: 9,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
      attribution: "&copy; OpenStreetMap &copy; CARTO | Radar: RainViewer",
      subdomains: "abcd",
      maxZoom: 18,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      radarLayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recenter & redraw spot + radius + camera pins
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    map.setView([spot.lat, spot.lon], spot.radiusKm > 55 ? 8 : 9, { animate: false });

    // Search radius circle
    L.circle([spot.lat, spot.lon], {
      radius: spot.radiusKm * 1000,
      color: "#38bdf8",
      weight: 1.5,
      opacity: 0.45,
      fillColor: "#38bdf8",
      fillOpacity: 0.06,
      dashArray: "6 6",
    }).addTo(layer);

    // Spot pin
    const spotMarker = L.circleMarker([spot.lat, spot.lon], {
      radius: 9,
      color: "#ffffff",
      weight: 2.5,
      fillColor: "#f59e0b",
      fillOpacity: 1,
    });
    spotMarker.bindTooltip(spot.name, { direction: "top", offset: [0, -8] });
    spotMarker.addTo(layer);

    // Camera pins
    for (const cam of cameras) {
      const camMarker = L.circleMarker([cam.lat, cam.lon], {
        radius: 7,
        color: "#0f172a",
        weight: 2,
        fillColor: "#38bdf8",
        fillOpacity: 0.95,
      });
      camMarker.bindTooltip(
        `${cam.name} (${formatDistance(cam.distanceKm, units)} ${cam.bearing})`,
        { direction: "top", offset: [0, -6] }
      );
      camMarker.on("click", () => onSelectCamera(cam));
      camMarker.addTo(layer);
    }
  }, [spot, cameras, units, onSelectCamera]);

  // Update RainViewer precipitation tile overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (radarLayerRef.current) {
      map.removeLayer(radarLayerRef.current);
      radarLayerRef.current = null;
    }

    if (!showRadar || !radar || !activeFrame) return;

    const tileUrl = `${radar.host}${activeFrame.path}/256/{z}/{x}/{y}/2/1_1.png`;
    const tileLayer = L.tileLayer(tileUrl, {
      opacity: 0.65,
      zIndex: 400,
      maxNativeZoom: 7,
      maxZoom: 18,
    });
    tileLayer.addTo(map);
    radarLayerRef.current = tileLayer;
  }, [showRadar, radar, activeFrame]);

  const frameTimeLabel = activeFrame
    ? new Date(activeFrame.time * 1000).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      })
    : "Loading radar...";

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-sky-400" />
          <h3 className="text-sm font-semibold text-white">
            Live Radar &amp; Camera Map
          </h3>
          <span className="hidden text-xs text-slate-400 sm:inline">
            · Amber = Position · Blue = Clickable Cameras
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowRadar((v) => !v)}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              showRadar
                ? "bg-sky-500/20 text-sky-300"
                : "bg-slate-800 text-slate-400 hover:text-slate-200"
            }`}
          >
            {showRadar ? "Radar ON" : "Radar OFF"}
          </button>
          {showRadar && frames.length > 1 && (
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              aria-label={playing ? "Pause radar" : "Play radar"}
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? "Pause" : "Play"}
            </button>
          )}
        </div>
      </div>

      <div ref={containerRef} className="h-72 w-full sm:h-96" />

      {showRadar && frames.length > 0 && (
        <div className="flex items-center gap-3 border-t border-slate-800 bg-slate-950/80 px-4 py-2.5 text-xs">
          <span
            className={`shrink-0 rounded px-2 py-0.5 font-semibold uppercase ${
              activeFrame?.kind === "nowcast"
                ? "bg-violet-500/20 text-violet-300"
                : "bg-sky-500/20 text-sky-300"
            }`}
          >
            {activeFrame?.kind === "nowcast" ? "Forecast" : "Radar"}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(0, frames.length - 1)}
            value={Math.min(frameIdx, Math.max(0, frames.length - 1))}
            onChange={(e) => {
              setPlaying(false);
              setFrameIdx(Number(e.target.value));
            }}
            className="w-full accent-sky-400"
            aria-label="Radar timeline"
          />
          <span className="w-20 shrink-0 text-right font-mono text-slate-300">
            {frameTimeLabel}
          </span>
        </div>
      )}
    </div>
  );
}
