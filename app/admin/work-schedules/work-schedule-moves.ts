import type { BoardCard, WorkSchedule } from "./work-schedule-board";

type Move = {
  saved: BoardCard;
  destination: string;
  readyAt: number;
  sending: boolean;
  timer?: ReturnType<typeof setTimeout>;
};

export function createScheduleMoves(
  save: (card: BoardCard, date: string) => Promise<WorkSchedule>,
  display: (card: BoardCard) => void,
) {
  const moves = new Map<string, Move>();

  function displayMove(move: Move, saveState: BoardCard["saveState"]) {
    display({ ...move.saved, workDate: move.destination, saveState });
  }

  function wait(move: Move) {
    if (move.saved.workDate === move.destination) {
      moves.delete(move.saved.id);
      display(move.saved);
      return;
    }

    displayMove(move, "waiting");
    move.timer = setTimeout(
      () => void send(move),
      Math.max(0, move.readyAt - Date.now()),
    );
  }

  async function send(move: Move) {
    const date = move.destination;
    move.sending = true;
    displayMove(move, "saving");
    try {
      const saved = await save(move.saved, date);
      move.saved = saved;
      move.sending = false;
      wait(move);
    } catch {
      move.sending = false;
      displayMove(move, "error");
    }
  }

  function moveTo(card: BoardCard, date: string) {
    let move = moves.get(card.id);
    if (card.workDate === date && card.saveState !== "error") return;

    if (!move) {
      move = { saved: card, destination: date, readyAt: 0, sending: false };
      moves.set(card.id, move);
    }

    clearTimeout(move.timer);
    move.destination = date;
    move.readyAt = Date.now() + 2000;
    if (move.sending) displayMove(move, "waiting");
    else wait(move);
  }

  function undoFailedMove(card: BoardCard) {
    const move = moves.get(card.id);
    if (!move || card.saveState !== "error") return;
    moves.delete(card.id);
    display(move.saved);
  }

  return { moveTo, undoFailedMove };
}
