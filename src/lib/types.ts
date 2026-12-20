export type UnitSystem = "metric" | "imperial";

export interface CustomCamera {
  id: string;
  name: string;
  imageUrl: string;
  orientation?: string;
}

export interface AlertRule {
  id: string;
  metric: "temp_below" | "temp_above" | "wind_gust_above" | "visibility_below" | "snow_above";
  /** Stored in metric units: °C, km/h, km, cm */
  threshold: number;
  enabled: boolean;
}

export interface Spot {
  id: string;
  name: string;
  lat: number;
  lon: number;
  radiusKm: number;
  notes?: string;
  pinned?: boolean;
  alertRules: AlertRule[];
  customCameras: CustomCamera[];
}

export interface CurrentWeather {
  time: string;
  temperatureC: number;
  feelsLikeC: number;
  humidity: number;
  dewPointC: number;
  pressureHpa: number;
  pressureTrend: "rising" | "falling" | "steady";
  windSpeedKmh: number;
  windGustsKmh: number;
  windDirectionDeg: number;
  precipitationMm: number;
  snowfallCm: number;
  cloudCover: number;
  visibilityKm: number;
  weatherCode: number;
  isDay: boolean;
  freezingLevelM: number | null;
  uvIndex: number | null;
}

export interface HourlyForecastItem {
  time: string;
  temperatureC: number;
  precipProb: number;
  precipitationMm: number;
  snowfallCm: number;
  windSpeedKmh: number;
  windGustsKmh: number;
  visibilityKm: number;
  freezingLevelM: number | null;
  weatherCode: number;
}

export interface DailyForecastItem {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  precipProbMax: number;
  precipitationSumMm: number;
  snowfallSumCm: number;
  windGustsMaxKmh: number;
  weatherCode: number;
  sunrise: string;
  sunset: string;
}

export interface DrivingConditions {
  rating: "good" | "caution" | "hazardous";
  summary: string;
  elevationM: number;
  freezingLevelM: number | null;
  snowRisk: "none" | "possible" | "likely";
  iceRisk: "low" | "moderate" | "high";
  visibilityStatus: "clear" | "reduced" | "poor";
  windStatus: "calm" | "breezy" | "strong" | "severe";
  factors: string[];
}

export interface WeatherResponse {
  lat: number;
  lon: number;
  elevationM: number;
  timezone: string;
  fetchedAt: string;
  current: CurrentWeather;
  hourly: HourlyForecastItem[];
  daily: DailyForecastItem[];
  driving: DrivingConditions;
  pressureHistoryHpa: { time: string; pressureHpa: number }[];
}

export interface CameraFeed {
  id: string;
  name: string;
  description?: string;
  source: "DriveBC" | "511 Alberta" | "511 Ontario" | "511 Manitoba" | "511 Nova Scotia" | "511 Yukon" | "Windy" | "Custom";
  lat: number;
  lon: number;
  distanceKm: number;
  bearing: string;
  orientation?: string;
  highway?: string;
  elevationM?: number | null;
  imageUrl: string;
  replayUrl?: string;
  updatedAt?: string;
  isStale?: boolean;
}

export interface CamerasResponse {
  lat: number;
  lon: number;
  radiusKm: number;
  fetchedAt: string;
  sourcesChecked: string[];
  cameras: CameraFeed[];
}

export interface RadarFrame {
  time: number;
  path: string;
  kind: "past" | "nowcast";
}

export interface RadarResponse {
  host: string;
  fetchedAt: string;
  frames: RadarFrame[];
}

export interface TriggeredAlert {
  spotId: string;
  spotName: string;
  ruleId: string;
  severity: "warning" | "watch";
  message: string;
}
