"use client";

import { useEffect, useState } from "react";
import { Crosshair, MapPin, Plus, Trash2, Video, X } from "lucide-react";
import type { CustomCamera, Spot } from "@/lib/types";
import { isValidLatLon, parseCoordinateInput, roundCoord } from "@/lib/geo";

interface SpotModalProps {
  open: boolean;
  initialSpot: Spot | null;
  onClose: () => void;
  onSave: (spot: Spot) => void;
  onDelete?: (spotId: string) => void;
}

export function SpotModal({
  open,
  initialSpot,
  onClose,
  onSave,
  onDelete,
}: SpotModalProps) {
  const [name, setName] = useState("");
  const [quickPaste, setQuickPaste] = useState("");
  const [latStr, setLatStr] = useState("");
  const [lonStr, setLonStr] = useState("");
  const [radiusKm, setRadiusKm] = useState(35);
  const [notes, setNotes] = useState("");
  const [customCameras, setCustomCameras] = useState<CustomCamera[]>([]);
  const [newCamName, setNewCamName] = useState("");
  const [newCamUrl, setNewCamUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    setQuickPaste("");
    setNewCamName("");
    setNewCamUrl("");
    if (initialSpot) {
      setName(initialSpot.name);
      setLatStr(String(initialSpot.lat));
      setLonStr(String(initialSpot.lon));
      setRadiusKm(initialSpot.radiusKm);
      setNotes(initialSpot.notes ?? "");
      setCustomCameras(initialSpot.customCameras ?? []);
    } else {
      setName("");
      setLatStr("");
      setLonStr("");
      setRadiusKm(35);
      setNotes("");
      setCustomCameras([]);
    }
  }, [open, initialSpot]);

  if (!open) return null;

  function handleQuickPasteChange(val: string) {
    setQuickPaste(val);
    const parsed = parseCoordinateInput(val);
    if (parsed) {
      setLatStr(String(parsed.lat));
      setLonStr(String(parsed.lon));
      setError(null);
    }
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported on this browser.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatStr(String(roundCoord(pos.coords.latitude)));
        setLonStr(String(roundCoord(pos.coords.longitude)));
        setLocating(false);
      },
      () => {
        setError("Could not read your current location. Enter coordinates manually.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function handleAddCustomCam() {
    const trimmedUrl = newCamUrl.trim();
    const trimmedName = newCamName.trim();
    if (!trimmedName) {
      setError("Enter a name for the custom camera.");
      return;
    }
    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== "https:") {
        setError("Custom camera image URLs must use https://.");
        return;
      }
    } catch {
      setError("Enter a valid https:// camera image URL.");
      return;
    }
    setCustomCameras((prev) => [
      ...prev,
      { id: `custom-${Date.now()}`, name: trimmedName, imageUrl: trimmedUrl },
    ]);
    setNewCamName("");
    setNewCamUrl("");
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const lat = Number(latStr.trim());
    const lon = Number(lonStr.trim());
    if (!name.trim()) {
      setError("Please give this position a name (e.g., Rogers Pass or Cabin).");
      return;
    }
    if (!isValidLatLon(lat, lon)) {
      setError("Enter valid coordinates: Latitude (-90 to 90) and Longitude (-180 to 180).");
      return;
    }

    const spot: Spot = {
      id: initialSpot?.id ?? `spot-${Date.now()}`,
      name: name.trim(),
      lat: roundCoord(lat),
      lon: roundCoord(lon),
      radiusKm,
      notes: notes.trim() || undefined,
      pinned: initialSpot?.pinned ?? false,
      alertRules: initialSpot?.alertRules ?? [
        { id: `rule-${Date.now()}-temp`, metric: "temp_below", threshold: 0, enabled: true },
        { id: `rule-${Date.now()}-wind`, metric: "wind_gust_above", threshold: 50, enabled: true },
      ],
      customCameras,
    };

    onSave(spot);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={initialSpot ? "Edit Position" : "Add Weather Position"}
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <MapPin className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-white">
              {initialSpot ? "Edit Weather Position" : "Add Weather Position"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Quick Paste Box */}
          <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-3.5">
            <label className="block text-xs font-semibold uppercase tracking-wide text-sky-300">
              Quick Paste Coordinates or Maps Link
            </label>
            <input
              type="text"
              value={quickPaste}
              onChange={(e) => handleQuickPasteChange(e.target.value)}
              placeholder='e.g. 51.1784, -115.5708  or paste Apple/Google Maps link'
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-200">
              Position Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rogers Pass, Cabin Dock, Highway 1"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-base text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-200">Latitude</label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={latStr}
                onChange={(e) => setLatStr(e.target.value)}
                placeholder="49.5917"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-base text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-200">Longitude</label>
              <input
                type="text"
                inputMode="decimal"
                required
                value={lonStr}
                onChange={(e) => setLonStr(e.target.value)}
                placeholder="-121.1118"
                className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-base text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
          >
            <Crosshair className="h-3.5 w-3.5 text-sky-400" />
            {locating ? "Finding location..." : "Use My Current Location"}
          </button>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-200">
                Nearby Camera Search Radius
              </label>
              <span className="text-sm font-semibold text-sky-300">{radiusKm} km</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="mt-1.5 w-full accent-sky-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-200">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Check wind before towing, winter tire zone"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          {/* Custom Camera URLs */}
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
              <Video className="h-4 w-4 text-sky-400" />
              Pin Custom Camera Snapshot URLs (Optional)
            </div>
            {customCameras.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {customCameras.map((cam) => (
                  <li
                    key={cam.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-1.5 text-xs text-slate-300"
                  >
                    <span className="truncate font-medium">{cam.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setCustomCameras((prev) => prev.filter((c) => c.id !== cam.id))
                      }
                      className="text-rose-400 hover:text-rose-300"
                      aria-label={`Remove ${cam.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-5">
              <input
                type="text"
                value={newCamName}
                onChange={(e) => setNewCamName(e.target.value)}
                placeholder="Cam name"
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder-slate-500 sm:col-span-2"
              />
              <input
                type="url"
                value={newCamUrl}
                onChange={(e) => setNewCamUrl(e.target.value)}
                placeholder="https://.../snapshot.jpg"
                className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white placeholder-slate-500 sm:col-span-2"
              />
              <button
                type="button"
                onClick={handleAddCustomCam}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            {initialSpot && onDelete ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDelete(initialSpot.id)}
                    className="rounded-xl bg-rose-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-rose-500"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-xl bg-slate-800 px-3 py-2 text-sm text-slate-300 hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3.5 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-4 w-4" /> Delete
                </button>
              )
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                Save Position
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
