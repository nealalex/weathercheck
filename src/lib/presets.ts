import type { Spot } from "./types";

export const DEFAULT_SPOTS: Spot[] = [
  {
    id: "coquihalla-summit",
    name: "Coquihalla Summit (Hwy 5)",
    lat: 49.5917,
    lon: -121.1118,
    radiusKm: 35,
    notes: "BC mountain pass — snow tires required Oct–Apr",
    pinned: true,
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
    pinned: true,
    alertRules: [
      { id: "r-banff-temp", metric: "temp_below", threshold: -10, enabled: true },
      { id: "r-banff-vis", metric: "visibility_below", threshold: 3, enabled: true },
    ],
    customCameras: [],
  },
  {
    id: "whistler-sea-to-sky",
    name: "Whistler / Sea-to-Sky (Hwy 99)",
    lat: 50.1163,
    lon: -122.9574,
    radiusKm: 30,
    notes: "Coastal mountain highway & freezing level watch",
    pinned: false,
    alertRules: [
      { id: "r-whis-snow", metric: "snow_above", threshold: 1, enabled: true },
    ],
    customCameras: [],
  },
  {
    id: "niagara-qew",
    name: "Toronto / QEW Corridor",
    lat: 43.4675,
    lon: -79.6877,
    radiusKm: 25,
    notes: "Southern Ontario lake-effect & highway cams",
    pinned: false,
    alertRules: [
      { id: "r-qew-wind", metric: "wind_gust_above", threshold: 55, enabled: true },
    ],
    customCameras: [],
  },
];
