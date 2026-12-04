import { jsonHeaders } from "@/app/session-api";
import { adminRequest } from "../admin-request";

export const path = "work-schedules";
export const priorities = { low: "Thấp", medium: "Trung bình", high: "Cao" };
export const weekdays = [
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
  "Chủ nhật",
];

export type WorkDetails = {
  title: string;
  startTime: string | null;
  content: string | null;
  priority: keyof typeof priorities;
};

export type WorkSchedule = WorkDetails & {
  id: string;
  workDate: string;
  status: "pending" | "done";
};

export type BoardCard = WorkSchedule & {
  saveState?: "waiting" | "saving" | "error";
  savingStatus?: boolean;
};

const vietnamDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function todayInVietnam(now = new Date()) {
  return vietnamDate.format(now);
}

export function shiftDate(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function mondayOf(date: string) {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return shiftDate(date, -((weekday + 6) % 7));
}

export function dateText(date: string) {
  return date.split("-").reverse().join("/");
}

export async function writeSchedule(
  id: string | undefined,
  input: Partial<Omit<WorkSchedule, "id">>,
) {
  const response = await adminRequest(id ? `${path}/${id}` : path, {
    method: id ? "PATCH" : "POST",
    headers: jsonHeaders,
    body: JSON.stringify(input),
  });
  return (await response.json()) as WorkSchedule;
}

export async function writeWeekStatus(
  weekStart: string,
  status: WorkSchedule["status"],
) {
  const response = await adminRequest(`${path}/week-status`, {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify({ weekStart, status }),
  });
  return (await response.json()) as { count: number; items: WorkSchedule[] };
}
