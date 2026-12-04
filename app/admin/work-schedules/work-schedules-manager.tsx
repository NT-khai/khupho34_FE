"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import forms from "@/app/components/forms.module.css";
import { showToast } from "@/app/components/toast";
import Icon from "@/app/components/ui-icon";
import { adminRequest } from "../admin-request";
import DeleteConfirmation from "../delete-confirmation";
import { useAdminList } from "../use-admin-list";
import WorkScheduleEditor from "./work-schedule-editor";
import {
  dateText,
  mondayOf,
  path,
  priorities,
  shiftDate,
  todayInVietnam,
  weekdays,
  writeSchedule,
  writeWeekStatus,
  type BoardCard,
  type WorkDetails,
  type WorkSchedule,
} from "./work-schedule-board";
import { createScheduleMoves } from "./work-schedule-moves";
import styles from "./work-schedules.module.css";

type Day = { date: string; label: string };
type Drag = { key: string; over?: string };

function timeText(time: string) {
  return time.endsWith(":00") ? time.slice(0, 5) : time;
}

function ScheduleCard({
  card,
  days,
  dragging,
  savingWeek,
  onDragStart,
  onDragEnd,
  onMove,
  onUndo,
  onToggle,
  onEdit,
  onDelete,
}: {
  card: BoardCard;
  days: Day[];
  dragging: boolean;
  savingWeek: boolean;
  onDragStart: (event: DragEvent<HTMLElement>, card: BoardCard) => void;
  onDragEnd: () => void;
  onMove: (card: BoardCard, date: string) => void;
  onUndo: (card: BoardCard) => void;
  onToggle: (card: BoardCard, checked: boolean) => void;
  onEdit: (card: BoardCard) => void;
  onDelete: (card: BoardCard) => void;
}) {
  const done = card.status === "done";
  return (
    <li
      className={styles.card}
      data-priority={card.priority}
      data-dragging={dragging}
      data-done={done}
    >
      <div className={styles.cardHeader}>
        <label
          className={styles.completion}
          title={done ? "Bỏ đánh dấu hoàn thành" : "Đánh dấu hoàn thành"}
        >
          <input
            type="checkbox"
            checked={done}
            disabled={savingWeek || !!card.saveState || card.savingStatus}
            aria-label={`Đánh dấu hoàn thành “${card.title}”`}
            onChange={(event) => onToggle(card, event.target.checked)}
          />
          <Icon name="check" />
        </label>
        <div
          className={styles.dragHandle}
          draggable={!savingWeek && !card.savingStatus}
          onDragStart={(event) => onDragStart(event, card)}
          onDragEnd={onDragEnd}
        >
          <span className={styles.grip} aria-hidden="true">
            ⠿
          </span>
          <h4>{card.title}</h4>
        </div>
      </div>
      <div className={styles.cardMeta}>
        {card.startTime && (
          <time className={styles.meta} dateTime={card.startTime}>
            {timeText(card.startTime)}
          </time>
        )}
        <span className={styles.priority}>
          Ưu tiên {priorities[card.priority].toLowerCase()}
        </span>
      </div>
      {card.content && <p className={styles.cardContent}>{card.content}</p>}
      <select
        className={styles.daySelect}
        aria-label={`Chọn ngày cho “${card.title}”`}
        value={card.workDate}
        disabled={savingWeek || card.savingStatus}
        onChange={(event) => onMove(card, event.target.value)}
      >
        {days.map(({ date, label }) => (
          <option key={date} value={date}>
            {label} · {dateText(date).slice(0, 5)}
          </option>
        ))}
      </select>
      {card.saveState === "error" ? (
        <div className={styles.saveError} role="alert">
          <p>Chưa lưu được ngày công tác.</p>
          <div className={styles.cardActions}>
            <button type="button" onClick={() => onMove(card, card.workDate)}>
              Thử lại
            </button>
            <button type="button" onClick={() => onUndo(card)}>
              Hoàn tác
            </button>
          </div>
        </div>
      ) : card.saveState || card.savingStatus ? (
        <p className={styles.meta} role="status">
          {card.saveState === "waiting" ? "Chờ lưu…" : "Đang lưu…"}
        </p>
      ) : (
        <div className={styles.cardActions}>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label={`Sửa “${card.title}”`}
            disabled={savingWeek}
            onClick={() => onEdit(card)}
          >
            Sửa
          </button>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label={`Xóa “${card.title}”`}
            disabled={savingWeek}
            onClick={() => onDelete(card)}
          >
            Xóa
          </button>
        </div>
      )}
    </li>
  );
}

export default function WorkSchedulesManager() {
  const [week, setWeek] = useState(() => mondayOf(todayInVietnam()));
  const [revision, setRevision] = useState(0);
  const [editor, setEditor] = useState<BoardCard | null>();
  const [confirmDelete, setConfirmDelete] = useState<BoardCard>();
  const [drag, setDrag] = useState<Drag>();
  const [savingWeek, setSavingWeek] = useState(false);
  const revealDate = useRef<string | undefined>(undefined);
  const [localCards, setLocalCards] = useState<
    Record<string, BoardCard | null>
  >({});
  const { data, error, loading } = useAdminList<WorkSchedule[]>(
    path,
    revision,
    "Không tải được lịch công tác.",
  );

  const [moves] = useState(() =>
    createScheduleMoves(
      (card, workDate) => writeSchedule(card.id, { workDate }),
      (card) => setLocalCards((current) => ({ ...current, [card.id]: card })),
    ),
  );

  const today = todayInVietnam();
  const days = weekdays.map((label, index) => ({
    label,
    date: shiftDate(week, index),
  }));
  const cardsByDate = useMemo(() => {
    const local = Object.values(localCards).filter((card) => card !== null);
    const rows = (data ?? []).filter(
      (row) => !Object.hasOwn(localCards, row.id),
    );

    const groups = new Map<string, BoardCard[]>();
    for (const card of [...local, ...rows]) {
      const group = groups.get(card.workDate);
      if (group) group.push(card);
      else groups.set(card.workDate, [card]);
    }
    for (const group of groups.values()) {
      group.sort((a, b) =>
        (a.startTime ?? "").localeCompare(b.startTime ?? ""),
      );
    }
    return groups;
  }, [data, localCards]);
  const hasUnsaved = Object.values(localCards).some(
    (card) => card?.saveState || card?.savingStatus,
  );
  const weekCards = days.flatMap(({ date }) => cardsByDate.get(date) ?? []);
  const doneCount = weekCards.filter((card) => card.status === "done").length;
  const weekDone = weekCards.length > 0 && doneCount === weekCards.length;
  const weekMixed = doneCount > 0 && !weekDone;
  const weekDisabled =
    savingWeek ||
    loading ||
    !!error ||
    !weekCards.length ||
    hasUnsaved ||
    !!drag;

  useEffect(() => {
    const date = revealDate.current;
    if (!date) return;
    revealDate.current = undefined;
    document.getElementById(`day-${date}`)?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }, [localCards, week]);

  useEffect(() => {
    if (!hasUnsaved && !savingWeek) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved, savingWeek]);

  async function saveDetails({
    workDate,
    ...details
  }: WorkDetails & { workDate: string }) {
    const changedDate = workDate !== editor?.workDate;
    const schedule = await writeSchedule(editor?.id, {
      ...details,
      ...(changedDate && { workDate }),
    });
    if (changedDate) {
      revealDate.current = schedule.workDate;
      setWeek(mondayOf(schedule.workDate));
    }
    setLocalCards((current) => ({ ...current, [schedule.id]: schedule }));
    setEditor(undefined);
    showToast(
      editor
        ? "Đã cập nhật công việc."
        : `Đã thêm công việc vào ngày ${dateText(schedule.workDate)}.`,
      "success",
    );
  }

  async function remove() {
    if (!confirmDelete) return;
    const { id } = confirmDelete;
    await adminRequest(`${path}/${id}`, { method: "DELETE" });
    setLocalCards((current) => ({ ...current, [id]: null }));
    setConfirmDelete(undefined);
    showToast("Đã xóa công việc.", "success");
  }

  async function toggleStatus(card: BoardCard, checked: boolean) {
    if (savingWeek || card.saveState || card.savingStatus) return;
    const status = checked ? "done" : "pending";
    setLocalCards((current) => ({
      ...current,
      [card.id]: { ...card, status, savingStatus: true },
    }));
    try {
      const saved = await writeSchedule(card.id, { status });
      setLocalCards((current) => ({ ...current, [card.id]: saved }));
      showToast(
        checked
          ? "Đã hoàn thành công việc."
          : "Đã chuyển công việc về chưa hoàn thành.",
      );
    } catch (failure) {
      setLocalCards((current) => ({ ...current, [card.id]: card }));
      showToast(
        failure instanceof Error
          ? failure.message
          : "Chưa lưu được trạng thái công việc.",
        "error",
      );
    }
  }

  async function toggleWeek(checked: boolean) {
    if (weekDisabled) return;
    setSavingWeek(true);
    try {
      const { items } = await writeWeekStatus(
        week,
        checked ? "done" : "pending",
      );
      setLocalCards((current) => {
        const next = { ...current };
        for (const card of weekCards) delete next[card.id];
        for (const item of items) next[item.id] = item;
        return next;
      });
      setRevision((value) => value + 1);
      showToast(
        checked
          ? "Đã hoàn thành công việc cả tuần."
          : "Đã chuyển công việc cả tuần về chưa hoàn thành.",
      );
    } catch (failure) {
      showToast(
        failure instanceof Error
          ? failure.message
          : "Chưa lưu được trạng thái công việc của tuần.",
        "error",
      );
    } finally {
      setSavingWeek(false);
    }
  }

  function startDrag(event: DragEvent<HTMLElement>, card: BoardCard) {
    if (savingWeek || card.savingStatus) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("application/x-work-schedule", card.id);
    setDrag({ key: card.id });
  }

  function allowDrop(event: DragEvent<HTMLElement>, date: string) {
    if (
      savingWeek ||
      !drag ||
      !event.dataTransfer.types.includes("application/x-work-schedule")
    )
      return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (drag.over !== date) setDrag({ key: drag.key, over: date });
  }

  function drop(event: DragEvent<HTMLElement>, date: string) {
    if (savingWeek || !drag) return;
    event.preventDefault();
    const key = event.dataTransfer.getData("application/x-work-schedule");
    setDrag(undefined);
    if (key !== drag.key) return;
    const card = Array.from(cardsByDate.values())
      .flat()
      .find((item) => item.id === key);
    if (card && !card.savingStatus) moves.moveTo(card, date);
  }

  function renderCard(card: BoardCard) {
    return (
      <ScheduleCard
        key={card.id}
        card={card}
        days={days}
        dragging={drag?.key === card.id}
        savingWeek={savingWeek}
        onDragStart={startDrag}
        onDragEnd={() => setDrag(undefined)}
        onMove={moves.moveTo}
        onUndo={moves.undoFailedMove}
        onToggle={toggleStatus}
        onEdit={setEditor}
        onDelete={setConfirmDelete}
      />
    );
  }

  return (
    <section
      className={styles.workspace}
      aria-labelledby="work-schedules-title"
    >
      <header className={styles.header}>
        <h1 id="work-schedules-title">Lịch công tác</h1>
        <button
          type="button"
          className={`${forms.primary} ${styles.withIcon}`}
          aria-haspopup="dialog"
          disabled={savingWeek}
          onClick={() => setEditor(null)}
        >
          <Icon name="plus" /> Thêm công việc
        </button>
      </header>

      {error && (
        <div className={forms.actions}>
          <p className={forms.error} role="alert">
            {error}
          </p>
          <button
            type="button"
            className={forms.secondary}
            onClick={() => setRevision((value) => value + 1)}
          >
            Thử lại
          </button>
        </div>
      )}

      <div className={styles.weekToolbar}>
        <h2 id="work-week-title">
          <time dateTime={week}>{dateText(week)}</time>
          {" – "}
          <time dateTime={days[6].date}>{dateText(days[6].date)}</time>
        </h2>
        <div className={styles.weekControls}>
          <label
            className={styles.weekCompletion}
            title={
              hasUnsaved
                ? "Hoàn tất các thay đổi đang chờ lưu trước khi duyệt cả tuần"
                : undefined
            }
          >
            <span className={styles.completion}>
              <input
                type="checkbox"
                checked={weekDone}
                disabled={weekDisabled}
                ref={(checkbox) => {
                  if (checkbox) checkbox.indeterminate = weekMixed;
                }}
                onChange={(event) => void toggleWeek(event.target.checked)}
              />
              <Icon name="check" />
              <span className={styles.mixedMark} aria-hidden="true" />
            </span>
            {savingWeek ? "Đang lưu cả tuần…" : "Hoàn thành cả tuần"}
          </label>
          <button
            type="button"
            className={forms.secondary}
            aria-label="Tuần trước"
            onClick={() => setWeek((date) => shiftDate(date, -7))}
          >
            <Icon name="chevronLeft" />
          </button>
          <button
            type="button"
            className={forms.secondary}
            onClick={() => setWeek(mondayOf(todayInVietnam()))}
          >
            Tuần này
          </button>
          <button
            type="button"
            className={forms.secondary}
            aria-label="Tuần sau"
            onClick={() => setWeek((date) => shiftDate(date, 7))}
          >
            <Icon name="chevronRight" />
          </button>
        </div>
      </div>

      {loading && (
        <p role="status" className={styles.meta}>
          Đang tải lịch công tác…
        </p>
      )}
      <div
        role="region"
        aria-labelledby="work-week-title"
        tabIndex={0}
        className={styles.boardScroll}
        onDragLeave={(event) => {
          if (
            !(event.relatedTarget instanceof Node) ||
            !event.currentTarget.contains(event.relatedTarget)
          ) {
            setDrag((active) => active && { key: active.key });
          }
        }}
      >
        <div className={styles.board} data-dragging={!!drag}>
          {days.map(({ date, label }) => {
            const cards = cardsByDate.get(date) ?? [];
            return (
              <section
                key={date}
                className={styles.column}
                data-today={date === today}
                data-over={drag?.over === date}
                aria-labelledby={`day-${date}`}
                onDragOver={(event) => allowDrop(event, date)}
                onDrop={(event) => drop(event, date)}
              >
                <header className={styles.dayHeader}>
                  <h3 id={`day-${date}`}>{label}</h3>
                  <time
                    dateTime={date}
                    aria-current={date === today ? "date" : undefined}
                  >
                    {dateText(date).slice(0, 5)}
                  </time>
                  {date === today && (
                    <span className={styles.todayLabel}>Hôm nay</span>
                  )}
                </header>
                {!!cards.length && (
                  <ul className={styles.cardList}>{cards.map(renderCard)}</ul>
                )}
                {cards.length === 0 && !loading && !error && (
                  <p className={styles.empty}>Chưa có công việc</p>
                )}
              </section>
            );
          })}
        </div>
      </div>

      {editor !== undefined && (
        <WorkScheduleEditor
          row={editor}
          onDismiss={() => setEditor(undefined)}
          onSave={saveDetails}
        />
      )}
      {confirmDelete && (
        <DeleteConfirmation
          message={`Xóa công việc “${confirmDelete.title}”?`}
          onConfirm={remove}
          onDismiss={() => setConfirmDelete(undefined)}
        />
      )}
    </section>
  );
}
