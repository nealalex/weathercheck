"use client";

import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Snowflake,
  Sun,
} from "lucide-react";
import { describeWeatherCode } from "@/lib/weatherCodes";

interface WeatherIconProps {
  code: number;
  className?: string;
}

export function WeatherIcon({ code, className = "h-6 w-6" }: WeatherIconProps) {
  const { icon } = describeWeatherCode(code);
  switch (icon) {
    case "sun":
      return <Sun className={`${className} text-amber-400`} />;
    case "partly-cloudy":
      return <CloudSun className={`${className} text-amber-300`} />;
    case "cloud":
      return <Cloud className={`${className} text-slate-300`} />;
    case "fog":
      return <CloudFog className={`${className} text-slate-400`} />;
    case "drizzle":
      return <CloudDrizzle className={`${className} text-sky-300`} />;
    case "rain":
      return <CloudRain className={`${className} text-sky-400`} />;
    case "freezing-rain":
      return <CloudSnow className={`${className} text-cyan-300`} />;
    case "snow":
      return <Snowflake className={`${className} text-cyan-200`} />;
    case "storm":
      return <CloudLightning className={`${className} text-yellow-400`} />;
  }
}
