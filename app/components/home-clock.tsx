"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import Icon from "./ui-icon";

const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "Asia/Ho_Chi_Minh",
});

const timeFormat = new Intl.DateTimeFormat("vi-VN", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
  timeZone: "Asia/Ho_Chi_Minh",
});

function subscribe(onTick: () => void) {
  const timer = window.setInterval(onTick, 1000);
  return () => window.clearInterval(timer);
}

function getTime() {
  return Math.floor(Date.now() / 1000) * 1000;
}

function VietnamClock() {
  const timestamp = useSyncExternalStore(subscribe, getTime, () => null);
  if (timestamp === null) return <span className="home-clock" aria-hidden="true" />;

  return (
    <time
      className="home-clock"
      dateTime={new Date(timestamp).toISOString()}
      title="Giờ Việt Nam"
    >
      <Icon name="clock" />
      <span className="home-clock-details">
        <span className="home-clock-time">{timeFormat.format(timestamp)}</span>
        <span className="home-clock-date">{dateFormat.format(timestamp)}</span>
      </span>
    </time>
  );
}

export default function HomeClock() {
  const pathname = usePathname();
  return pathname === "/" ? <VietnamClock /> : null;
}
