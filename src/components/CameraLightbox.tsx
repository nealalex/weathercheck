"use client";

import { useEffect, useState } from "react";
import { Compass, ExternalLink, MapPin, Mountain, RefreshCw, X } from "lucide-react";
import type { CameraFeed, UnitSystem } from "@/lib/types";
import { formatDistance, formatElevation, formatRelativeTime } from "@/lib/format";

interface CameraLightboxProps {
  camera: CameraFeed | null;
  units: UnitSystem;
  onClose: () => void;
}

export function CameraLightbox({ camera, units, onClose }: CameraLightboxProps) {
  const [cacheBust, setCacheBust] = useState(0);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
    setCacheBust(0);
  }, [camera?.id]);

  useEffect(() => {
    if (!camera) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [camera, onClose]);

  if (!camera) return null;

  const sep = camera.imageUrl.includes("?") ? "&" : "?";
  const src = cacheBust > 0 ? `${camera.imageUrl}${sep}_r=${cacheBust}` : camera.imageUrl;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={camera.name}
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-xs font-semibold text-sky-300">
                {camera.source}
              </span>
              {camera.highway && (
                <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300">
                  {camera.highway}
                </span>
              )}
              {camera.orientation && (
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300">
                  <Compass className="h-3 w-3 text-sky-400" /> Facing {camera.orientation}
                </span>
              )}
            </div>
            <h3 className="mt-1.5 text-lg font-semibold text-white">{camera.name}</h3>
            {camera.description && (
              <p className="mt-0.5 text-sm text-slate-400">{camera.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close camera view"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Image */}
        <div className="relative flex aspect-video w-full items-center justify-center bg-black">
          {imgError ? (
            <div className="p-6 text-center text-slate-400">
              <p className="text-base font-medium text-slate-200">
                Camera snapshot is temporarily unavailable
              </p>
              <p className="mt-1 text-sm">
                Some highway cameras go offline during maintenance or heavy storms.
              </p>
              <button
                type="button"
                onClick={() => {
                  setImgError(false);
                  setCacheBust((n) => n + 1);
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500"
              >
                <RefreshCw className="h-4 w-4" /> Try Again
              </button>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={camera.name}
              onError={() => setImgError(true)}
              className="h-full w-full object-contain"
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/95 px-5 py-3.5 text-sm text-slate-300">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-sky-400" />
              {formatDistance(camera.distanceKm, units)} {camera.bearing}
            </span>
            {camera.elevationM !== null && camera.elevationM !== undefined && (
              <span className="inline-flex items-center gap-1.5">
                <Mountain className="h-4 w-4 text-emerald-400" />
                {formatElevation(camera.elevationM, units)}
              </span>
            )}
            <span className="text-slate-400">
              Updated {formatRelativeTime(camera.updatedAt)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setImgError(false);
                setCacheBust((n) => n + 1);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-100 transition hover:bg-slate-700"
            >
              <RefreshCw className="h-4 w-4" /> Refresh Frame
            </button>
            {camera.replayUrl && camera.replayUrl.startsWith("https://") && (
              <a
                href={camera.replayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-sky-500"
              >
                Replay / Source <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
