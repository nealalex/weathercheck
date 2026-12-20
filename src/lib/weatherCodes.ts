import type { CurrentWeather, DrivingConditions } from "./types";

export interface WeatherCodeInfo {
  label: string;
  icon: "sun" | "partly-cloudy" | "cloud" | "fog" | "drizzle" | "rain" | "freezing-rain" | "snow" | "storm";
  isSnow: boolean;
  isFreezingPrecip: boolean;
}

export function describeWeatherCode(code: number): WeatherCodeInfo {
  if (code === 0) return { label: "Clear Sky", icon: "sun", isSnow: false, isFreezingPrecip: false };
  if (code === 1) return { label: "Mainly Clear", icon: "partly-cloudy", isSnow: false, isFreezingPrecip: false };
  if (code === 2) return { label: "Partly Cloudy", icon: "partly-cloudy", isSnow: false, isFreezingPrecip: false };
  if (code === 3) return { label: "Overcast", icon: "cloud", isSnow: false, isFreezingPrecip: false };
  if (code === 45 || code === 48) return { label: "Fog / Rime Fog", icon: "fog", isSnow: false, isFreezingPrecip: code === 48 };
  if (code >= 51 && code <= 55) return { label: "Drizzle", icon: "drizzle", isSnow: false, isFreezingPrecip: false };
  if (code === 56 || code === 57) return { label: "Freezing Drizzle", icon: "freezing-rain", isSnow: false, isFreezingPrecip: true };
  if (code >= 61 && code <= 65) return { label: code === 65 ? "Heavy Rain" : "Rain", icon: "rain", isSnow: false, isFreezingPrecip: false };
  if (code === 66 || code === 67) return { label: "Freezing Rain", icon: "freezing-rain", isSnow: false, isFreezingPrecip: true };
  if (code >= 71 && code <= 77) return { label: code >= 75 ? "Heavy Snow" : "Snow", icon: "snow", isSnow: true, isFreezingPrecip: false };
  if (code >= 80 && code <= 82) return { label: "Rain Showers", icon: "rain", isSnow: false, isFreezingPrecip: false };
  if (code === 85 || code === 86) return { label: "Snow Showers", icon: "snow", isSnow: true, isFreezingPrecip: false };
  if (code >= 95) return { label: "Thunderstorm", icon: "storm", isSnow: false, isFreezingPrecip: false };
  return { label: "Conditions Updating", icon: "cloud", isSnow: false, isFreezingPrecip: false };
}

export function assessDrivingConditions(
  current: CurrentWeather,
  elevationM: number
): DrivingConditions {
  const info = describeWeatherCode(current.weatherCode);
  const factors: string[] = [];
  let hazardScore = 0;

  // Ice risk
  let iceRisk: DrivingConditions["iceRisk"] = "low";
  if (info.isFreezingPrecip) {
    iceRisk = "high";
    hazardScore += 3;
    factors.push("Freezing rain or drizzle reported — slick roads likely");
  } else if (
    current.temperatureC <= 1 &&
    (current.precipitationMm > 0 || current.snowfallCm > 0 || current.humidity >= 85)
  ) {
    iceRisk = current.temperatureC <= 0 && current.precipitationMm > 0 ? "high" : "moderate";
    hazardScore += iceRisk === "high" ? 2 : 1;
    factors.push(`Near/below freezing (${Math.round(current.temperatureC)}°C) with surface moisture — watch for black ice`);
  }

  // Snow risk & freezing level vs elevation
  let snowRisk: DrivingConditions["snowRisk"] = "none";
  if (info.isSnow || current.snowfallCm > 0) {
    snowRisk = "likely";
    hazardScore += current.snowfallCm >= 1 ? 2 : 1;
    factors.push(
      current.snowfallCm > 0
        ? `Active snowfall (${current.snowfallCm.toFixed(1)} cm/hr)`
        : "Snowfall in the area"
    );
  } else if (
    current.freezingLevelM !== null &&
    current.freezingLevelM <= elevationM + 200 &&
    current.precipitationMm > 0
  ) {
    snowRisk = "possible";
    hazardScore += 1;
    factors.push(
      `Freezing level (${Math.round(current.freezingLevelM)} m) near spot elevation (${Math.round(elevationM)} m)`
    );
  }

  // Visibility
  let visibilityStatus: DrivingConditions["visibilityStatus"] = "clear";
  if (current.visibilityKm < 1.5) {
    visibilityStatus = "poor";
    hazardScore += 3;
    factors.push(`Poor visibility (${current.visibilityKm.toFixed(1)} km)`);
  } else if (current.visibilityKm < 5) {
    visibilityStatus = "reduced";
    hazardScore += 1;
    factors.push(`Reduced visibility (${current.visibilityKm.toFixed(1)} km)`);
  }

  // Wind gusts
  let windStatus: DrivingConditions["windStatus"] = "calm";
  if (current.windGustsKmh >= 70) {
    windStatus = "severe";
    hazardScore += 2;
    factors.push(`Severe wind gusts (${Math.round(current.windGustsKmh)} km/h)`);
  } else if (current.windGustsKmh >= 45) {
    windStatus = "strong";
    hazardScore += 1;
    factors.push(`Strong crosswind gusts (${Math.round(current.windGustsKmh)} km/h)`);
  } else if (current.windGustsKmh >= 25) {
    windStatus = "breezy";
  }

  let rating: DrivingConditions["rating"] = "good";
  let summary = "Clear travel conditions — no major weather hazards detected.";
  if (hazardScore >= 3) {
    rating = "hazardous";
    summary = "Hazardous mountain/highway conditions — check live cams before heading out.";
  } else if (hazardScore >= 1) {
    rating = "caution";
    summary = "Use caution — winter or visibility weather factors present.";
  }

  return {
    rating,
    summary,
    elevationM: Math.round(elevationM),
    freezingLevelM: current.freezingLevelM !== null ? Math.round(current.freezingLevelM) : null,
    snowRisk,
    iceRisk,
    visibilityStatus,
    windStatus,
    factors,
  };
}
