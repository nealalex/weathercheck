import type { Spot } from "./types";

export const NORTHERN_BC_SPOTS: Spot[] = [
  {
    id: "fort-st-john",
    name: "Fort St. John (Hwy 97)",
    lat: 56.2465,
    lon: -120.8476,
    radiusKm: 45,
    notes: "Peace Region / Alaska Highway corridor",
    pinned: true,
    alertRules: [
      { id: "r-fsj-temp", metric: "temp_below", threshold: -20, enabled: true },
      { id: "r-fsj-wind", metric: "wind_gust_above", threshold: 50, enabled: true },
    ],
    customCameras: [],
  },
  {
    id: "dawson-creek",
    name: "Dawson Creek (Mile 0, Hwy 97)",
    lat: 55.7596,
    lon: -120.2377,
    radiusKm: 45,
    notes: "Start of the Alaska Highway & Peace River approaches",
    pinned: true,
    alertRules: [
      { id: "r-dc-temp", metric: "temp_below", threshold: -20, enabled: true },
      { id: "r-dc-vis", metric: "visibility_below", threshold: 3, enabled: true },
    ],
    customCameras: [],
  },
  {
    id: "fort-nelson",
    name: "Fort Nelson (Alaska Hwy)",
    lat: 58.805,
    lon: -122.6972,
    radiusKm: 65,
    notes: "Northern Rockies corridor — watch for extreme cold & drifting snow",
    pinned: true,
    alertRules: [
      { id: "r-fn-temp", metric: "temp_below", threshold: -25, enabled: true },
      { id: "r-fn-wind", metric: "wind_gust_above", threshold: 50, enabled: true },
    ],
    customCameras: [],
  },
  {
    id: "liard-hot-springs",
    name: "Liard River Hot Springs (Hwy 97)",
    lat: 59.4256,
    lon: -126.0964,
    radiusKm: 80,
    notes: "Remote northern Alaska Highway — Muncho Lake & Liard River bridge",
    pinned: false,
    alertRules: [
      { id: "r-liard-temp", metric: "temp_below", threshold: -25, enabled: true },
      { id: "r-liard-snow", metric: "snow_above", threshold: 1, enabled: true },
    ],
    customCameras: [],
  },
  {
    id: "watson-lake",
    name: "Watson Lake, YT (Alaska Hwy North)",
    lat: 60.0633,
    lon: -128.7089,
    radiusKm: 80,
    notes: "BC / Yukon border — Sign Post Forest & Hwy 1/37 junction",
    pinned: false,
    alertRules: [
      { id: "r-wl-temp", metric: "temp_below", threshold: -30, enabled: true },
    ],
    customCameras: [],
  },
  {
    id: "pine-pass",
    name: "Pine Pass / Azouzetta Lake (Hwy 97)",
    lat: 55.3986,
    lon: -122.6172,
    radiusKm: 45,
    notes: "Key Northern BC mountain pass between Prince George & Dawson Creek",
    pinned: false,
    alertRules: [
      { id: "r-pine-temp", metric: "temp_below", threshold: 0, enabled: true },
      { id: "r-pine-snow", metric: "snow_above", threshold: 1, enabled: true },
    ],
    customCameras: [],
  },
];

export const DEFAULT_SPOTS: Spot[] = [
  ...NORTHERN_BC_SPOTS,
  {
    id: "coquihalla-summit",
    name: "Coquihalla Summit (Hwy 5)",
    lat: 49.5917,
    lon: -121.1118,
    radiusKm: 35,
    notes: "BC mountain pass — snow tires required Oct–Apr",
    pinned: false,
    alertRules: [
      { id: "r-coq-temp", metric: "temp_below", threshold: 0, enabled: true },
      { id: "r-coq-wind", metric: "wind_gust_above", threshold: 50, enabled: true },
    ],
    customCameras: [],
  },
  {
    id: "banff-trans-canada",
    name: "Banff / Bow Valley (Hwy 1)",
    lat: 51.1784,
    lon: -115.5708,
    radiusKm: 45,
    notes: "Rockies corridor & mountain pass weather",
    pinned: false,
    alertRules: [
      { id: "r-banff-temp", metric: "temp_below", threshold: -10, enabled: true },
      { id: "r-banff-vis", metric: "visibility_below", threshold: 3, enabled: true },
    ],
    customCameras: [],
  },
];
