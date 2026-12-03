export type CurrentWeather = {
  temperature: number;
  code: number;
  windSpeed: number;
  isDay: boolean;
  observedAt: number;
};

const drizzleCodes = [51, 53, 55, 56, 57];
const rainCodes = [61, 63, 65, 66, 67, 80, 81, 82];
const stormCodes = [95, 96, 97, 99];

export function describeWeather({ code, windSpeed, isDay }: CurrentWeather) {
  const rainLabel = stormCodes.includes(code) ? "Mưa dông"
    : rainCodes.includes(code) ? "Có mưa"
    : drizzleCodes.includes(code) ? "Mưa phùn"
    : null;
  if (rainLabel) return { label: rainLabel, icon: "cloudRain", effect: "rain" } as const;

  const clear = code === 0 || code === 1;
  const label = clear ? (isDay ? "Trời nắng" : "Trời quang")
    : code === 2 || code === 3 ? "Có mây"
    : code === 45 || code === 48 ? "Sương mù"
    : [71, 73, 75, 77, 85, 86].includes(code) ? "Có tuyết"
    : "Thời tiết hiện tại";

  if (windSpeed >= 20) return { label, icon: "wind", effect: "wind" } as const;
  if (clear && isDay) return { label, icon: "sun", effect: "sun" } as const;
  return { label, icon: clear ? "moon" : "cloud", effect: null } as const;
}
