"use client";

import { useEffect, useState } from "react";
import { describeWeather, type CurrentWeather } from "../weather";
import Icon from "./ui-icon";
import styles from "./home-weather.module.css";

const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Ho_Chi_Minh",
});

export default function HomeWeather() {
  const [weather, setWeather] = useState<CurrentWeather | null>();

  useEffect(() => {
    let request: AbortController | undefined;

    async function refresh() {
      if (document.hidden || request) return;
      const controller = new AbortController();
      request = controller;
      try {
        const response = await fetch("/api/public/weather", {
          signal: controller.signal,
          cache: "no-store",
        });
        const data = response.ok
          ? ((await response.json()) as CurrentWeather)
          : null;
        if (!controller.signal.aborted) setWeather(data);
      } catch {
        if (!controller.signal.aborted) setWeather(null);
      } finally {
        request = undefined;
      }
    }

    void refresh();
    const timer = window.setInterval(refresh, 10 * 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      request?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const description = weather ? describeWeather(weather) : null;
  return (
    <aside
      className={styles.card}
      aria-label="Thời tiết Thủ Đức"
      data-weather-effect={description?.effect ?? undefined}
    >
      <span className={styles.icon}>
        <Icon name={description?.icon ?? "cloud"} />
      </span>
      {weather && description ? (
        <div>
          <div className={styles.summary}>
            <strong>{Math.round(weather.temperature)}°C</strong>
            <span>{description.label}</span>
            {description.effect === "wind" && (
              <span>Gió {Math.round(weather.windSpeed)} km/h</span>
            )}
          </div>
          <div className={styles.details}>
            <span>--Thủ Đức--</span>
          </div>
        </div>
      ) : (
        <p className={styles.status} role="status">
          {weather === undefined
            ? "Đang tải thời tiết…"
            : "Chưa tải được thời tiết Thủ Đức."}
        </p>
      )}
    </aside>
  );
}
