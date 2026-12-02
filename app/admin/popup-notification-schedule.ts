const calendarDateFormat = new Intl.DateTimeFormat("sv-SE", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function popupCalendarDate(value: unknown, exclusive = false) {
  const time = typeof value === "string" ? Date.parse(value) : NaN;
  return Number.isFinite(time)
    ? calendarDateFormat.format(time - (exclusive ? 1 : 0))
    : "";
}

function startOfDay(date: string) {
  return new Date(date + "T00:00:00+07:00").toISOString();
}

function dayAfter(date: string) {
  const end = new Date(date + "T00:00:00+07:00");
  end.setUTCDate(end.getUTCDate() + 1);
  return end.toISOString();
}

export function popupEditorBody(
  form: FormData,
  original: Record<string, unknown> | null,
) {
  const title = String(form.get("title") ?? "").trim();
  const content = String(form.get("content") ?? "").trim() || null;
  const status = form.has("status") ? "active" : "off";
  const startDate = String(form.get("startAt") ?? "");
  const endDate = String(form.get("endAt") ?? "");
  if (endDate && endDate < startDate)
    throw new Error("Ngày kết thúc phải từ ngày bắt đầu trở đi.");

  const body: Record<string, string | null> = {};
  if (!original || title !== original.title) body.title = title;
  if (!original || content !== original.content) body.content = content;
  if (!original || status !== original.status) body.status = status;

  const previousStart = popupCalendarDate(original?.startAt);
  const previousEnd = popupCalendarDate(original?.endAt, true);
  if (!original || startDate !== previousStart || endDate !== previousEnd) {
    body.startAt =
      original && startDate === previousStart
        ? String(original.startAt)
        : startOfDay(startDate);
    body.endAt = !endDate
      ? null
      : original && endDate === previousEnd
        ? String(original.endAt)
        : dayAfter(endDate);
  }
  return body;
}
