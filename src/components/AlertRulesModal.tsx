"use client";

import { useEffect, useState } from "react";
import { Bell, Plus, Trash2, X } from "lucide-react";
import type { AlertRule, Spot, UnitSystem } from "@/lib/types";
import { describeRule } from "@/lib/format";

interface AlertRulesModalProps {
  spot: Spot | null;
  units: UnitSystem;
  onClose: () => void;
  onSaveRules: (spotId: string, rules: AlertRule[]) => void;
}

const METRIC_OPTIONS: { value: AlertRule["metric"]; label: string; unitMetric: string; defaultVal: number }[] = [
  { value: "temp_below", label: "Temperature drops below", unitMetric: "°C", defaultVal: 0 },
  { value: "temp_above", label: "Temperature rises above", unitMetric: "°C", defaultVal: 30 },
  { value: "wind_gust_above", label: "Wind gusts exceed", unitMetric: "km/h", defaultVal: 50 },
  { value: "visibility_below", label: "Visibility drops below", unitMetric: "km", defaultVal: 3 },
  { value: "snow_above", label: "Snowfall exceeds", unitMetric: "cm/hr", defaultVal: 1 },
];

export function AlertRulesModal({
  spot,
  units,
  onClose,
  onSaveRules,
}: AlertRulesModalProps) {
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [metric, setMetric] = useState<AlertRule["metric"]>("wind_gust_above");
  const [thresholdStr, setThresholdStr] = useState("50");

  useEffect(() => {
    if (spot) {
      setRules(spot.alertRules);
    }
  }, [spot]);

  if (!spot) return null;

  const selectedMeta = METRIC_OPTIONS.find((m) => m.value === metric) ?? METRIC_OPTIONS[0];

  function handleAddRule() {
    const val = Number(thresholdStr);
    if (!Number.isFinite(val)) return;
    // Convert imperial input to metric storage if user is viewing imperial
    let metricVal = val;
    if (units === "imperial") {
      if (metric === "temp_below" || metric === "temp_above") {
        metricVal = Math.round((((val - 32) * 5) / 9) * 10) / 10;
      } else if (metric === "wind_gust_above" || metric === "visibility_below") {
        metricVal = Math.round((val / 0.621371) * 10) / 10;
      } else if (metric === "snow_above") {
        metricVal = Math.round((val / 0.393701) * 10) / 10;
      }
    }
    const next: AlertRule = {
      id: `rule-${Date.now()}`,
      metric,
      threshold: metricVal,
      enabled: true,
    };
    setRules((prev) => [...prev, next]);
  }

  function unitLabelFor(m: AlertRule["metric"]): string {
    if (units === "metric") {
      return METRIC_OPTIONS.find((o) => o.value === m)?.unitMetric ?? "";
    }
    if (m === "temp_below" || m === "temp_above") return "°F";
    if (m === "wind_gust_above") return "mph";
    if (m === "visibility_below") return "mi";
    return "in/hr";
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Watchdog alerts for ${spot.name}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Bell className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Watchdog Alerts</h2>
              <p className="text-xs text-slate-400">{spot.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close alerts modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-2.5">
          {rules.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-700 p-4 text-center text-sm text-slate-400">
              No threshold alerts set for this position yet. Add one below!
            </p>
          ) : (
            rules.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5"
              >
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={r.enabled}
                    onChange={() =>
                      setRules((prev) =>
                        prev.map((item) =>
                          item.id === r.id ? { ...item, enabled: !item.enabled } : item
                        )
                      )
                    }
                    className="h-4 w-4 rounded accent-amber-400"
                  />
                  <span
                    className={`text-sm font-medium ${
                      r.enabled ? "text-slate-100" : "text-slate-500 line-through"
                    }`}
                  >
                    {describeRule(r, units)}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => setRules((prev) => prev.filter((item) => item.id !== r.id))}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                  aria-label="Remove alert rule"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Add new rule */}
        <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Add New Threshold
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-12">
            <select
              value={metric}
              onChange={(e) => {
                const nextMetric = e.target.value as AlertRule["metric"];
                setMetric(nextMetric);
                const meta = METRIC_OPTIONS.find((o) => o.value === nextMetric);
                if (meta) setThresholdStr(String(meta.defaultVal));
              }}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-white sm:col-span-6"
            >
              {METRIC_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1.5 sm:col-span-3">
              <input
                type="number"
                step="any"
                value={thresholdStr}
                onChange={(e) => setThresholdStr(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-white"
              />
              <span className="shrink-0 text-xs font-medium text-slate-400">
                {unitLabelFor(selectedMeta.value)}
              </span>
            </div>
            <button
              type="button"
              onClick={handleAddRule}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-amber-500/20 px-3 py-2 text-sm font-semibold text-amber-300 hover:bg-amber-500/30 sm:col-span-3"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveRules(spot.id, rules);
              onClose();
            }}
            className="rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400"
          >
            Save Alerts
          </button>
        </div>
      </div>
    </div>
  );
}
