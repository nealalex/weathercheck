import type { AlertRule, Spot, TriggeredAlert, UnitSystem, WeatherResponse } from "./types";

export function formatTemp(c: number, units: UnitSystem): string {
  if (units === "imperial") {
    return `${Math.round((c * 9) / 5 + 32)}°F`;
  }
  return `${Math.round(c)}°C`;
}

export function formatSpeed(kmh: number, units: UnitSystem): string {
  if (units === "imperial") {
    return `${Math.round(kmh * 0.621371)} mph`;
  }
  return `${Math.round(kmh)} km/h`;
}

export function formatDistance(km: number, units: UnitSystem): string {
  if (units === "imperial") {
    return `${(km * 0.621371).toFixed(1)} mi`;
  }
  return `${km.toFixed(1)} km`;
}

export function formatElevation(meters: number, units: UnitSystem): string {
  if (units === "imperial") {
    return `${Math.round(meters * 3.28084).toLocaleString()} ft`;
  }
  return `${Math.round(meters).toLocaleString()} m`;
}

export function formatSnow(cm: number, units: UnitSystem): string {
  if (units === "imperial") {
    return `${(cm * 0.393701).toFixed(1)} in`;
  }
  return `${cm.toFixed(1)} cm`;
}

export function formatPrecip(mm: number, units: UnitSystem): string {
  if (units === "imperial") {
    return `${(mm * 0.0393701).toFixed(2)} in`;
  }
  return `${mm.toFixed(1)} mm`;
}

export function formatPressure(hpa: number, units: UnitSystem): string {
  if (units === "imperial") {
    return `${(hpa * 0.02953).toFixed(2)} inHg`;
  }
  return `${(hpa / 10).toFixed(1)} kPa`;
}

export function formatRelativeTime(isoString?: string): string {
  if (!isoString) return "Live";
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return "Live";
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}

export function formatHourLabel(isoString: string): string {
  const parts = isoString.split("T");
  if (parts.length < 2) return isoString;
  const hour = Number(parts[1].slice(0, 2));
  if (Number.isNaN(hour)) return parts[1].slice(0, 5);
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

export function formatDayLabel(dateStr: string, index: number): string {
  if (index === 0) return "Today";
  if (index === 1) return "Tomorrow";
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric" });
}

export function describeRule(rule: AlertRule, units: UnitSystem): string {
  switch (rule.metric) {
    case "temp_below":
      return `Temp below ${formatTemp(rule.threshold, units)}`;
    case "temp_above":
      return `Temp above ${formatTemp(rule.threshold, units)}`;
    case "wind_gust_above":
      return `Wind gusts over ${formatSpeed(rule.threshold, units)}`;
    case "visibility_below":
      return `Visibility under ${formatDistance(rule.threshold, units)}`;
    case "snow_above":
      return `Snowfall over ${formatSnow(rule.threshold, units)}/hr`;
  }
}

export function evaluateAlerts(
  spot: Spot,
  weather: WeatherResponse | undefined,
  units: UnitSystem
): TriggeredAlert[] {
  if (!weather) return [];
  const triggered: TriggeredAlert[] = [];
  const cur = weather.current;

  for (const rule of spot.alertRules) {
    if (!rule.enabled) continue;
    let hit = false;
    let detail = "";

    switch (rule.metric) {
      case "temp_below":
        if (cur.temperatureC <= rule.threshold) {
          hit = true;
          detail = `Temp is ${formatTemp(cur.temperatureC, units)} (≤ ${formatTemp(rule.threshold, units)})`;
        }
        break;
      case "temp_above":
        if (cur.temperatureC >= rule.threshold) {
          hit = true;
          detail = `Temp is ${formatTemp(cur.temperatureC, units)} (≥ ${formatTemp(rule.threshold, units)})`;
        }
        break;
      case "wind_gust_above":
        if (cur.windGustsKmh >= rule.threshold) {
          hit = true;
          detail = `Wind gusts ${formatSpeed(cur.windGustsKmh, units)} (≥ ${formatSpeed(rule.threshold, units)})`;
        }
        break;
      case "visibility_below":
        if (cur.visibilityKm <= rule.threshold) {
          hit = true;
          detail = `Visibility ${formatDistance(cur.visibilityKm, units)} (≤ ${formatDistance(rule.threshold, units)})`;
        }
        break;
      case "snow_above":
        if (cur.snowfallCm >= rule.threshold) {
          hit = true;
          detail = `Snowfall ${formatSnow(cur.snowfallCm, units)}/hr (≥ ${formatSnow(rule.threshold, units)}/hr)`;
        }
        break;
    }

    if (hit) {
      triggered.push({
        spotId: spot.id,
        spotName: spot.name,
        ruleId: rule.id,
        severity: rule.metric === "visibility_below" || rule.metric === "wind_gust_above" ? "warning" : "watch",
        message: detail,
      });
    }
  }

  return triggered;
}
