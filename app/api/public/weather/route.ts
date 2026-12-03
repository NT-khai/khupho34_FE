import { connection } from "next/server";
import type { CurrentWeather } from "@/app/weather";

function readCurrentWeather(payload: unknown): CurrentWeather | null {
  if (!payload || typeof payload !== "object" || !("current" in payload)) return null;
  if (!payload.current || typeof payload.current !== "object") return null;

  const current = payload.current as Record<string, unknown>;
  const {
    temperature_2m: temperature,
    weather_code: code,
    wind_speed_10m: windSpeed,
    is_day: day,
    time,
  } = current;
  if (
    typeof temperature !== "number" || !Number.isFinite(temperature) ||
    typeof code !== "number" || !Number.isInteger(code) ||
    typeof windSpeed !== "number" || !Number.isFinite(windSpeed) || windSpeed < 0 ||
    (day !== 0 && day !== 1) ||
    typeof time !== "number" || !Number.isSafeInteger(time)
  ) return null;

  const observedAt = time * 1000;
  const age = Date.now() - observedAt;
  if (age < -15 * 60_000 || age > 60 * 60_000) return null;
  return { temperature, code, windSpeed, isDay: day === 1, observedAt };
}

export async function GET() {
  await connection();

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: "10.8331",
    longitude: "106.755",
    current: "temperature_2m,weather_code,wind_speed_10m,is_day",
    temperature_unit: "celsius",
    wind_speed_unit: "kmh",
    timeformat: "unixtime",
  }).toString();

  let weather: CurrentWeather | null = null;
  try {
    const response = await fetch(url, {
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(4000),
    });
    if (response.ok) weather = readCurrentWeather(await response.json());
  } catch {
    // Weather is optional and should never block the homepage.
  }

  return Response.json(weather, {
    status: weather ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
