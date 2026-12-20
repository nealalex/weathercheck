import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WeatherWatch — Position & Camera Monitor",
    short_name: "WeatherWatch",
    description:
      "Monitor favorite Canadian weather positions, mountain passes, live highway traffic cams, animated radar, and custom condition alerts.",
    start_url: "/",
    display: "standalone",
    background_color: "#090f1d",
    theme_color: "#0f172a",
    orientation: "any",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
