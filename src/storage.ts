export type Row = [number, number];

export interface GameRecord {
  id: string;
  started: number;
  ended: number;
  us: number;
  them: number;
  rows: Row[];
  /** 'us' or 'them' when a team reached the target first; null when the game was left unfinished. */
  winner: 'us' | 'them' | null;
}

export const TARGET = 152;
const ROWS_KEY = 'baloot-score-v1';
const STARTED_KEY = 'baloot-score-started';
const HISTORY_KEY = 'baloot-score-history-v1';

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

export const sum = (rows: Row[], i: 0 | 1) => rows.reduce((a, r) => a + r[i], 0);

export function winnerOf(rows: Row[]): 'us' | 'them' | null {
  const us = sum(rows, 0);
  const them = sum(rows, 1);
  if ((us >= TARGET || them >= TARGET) && us !== them) return us > them ? 'us' : 'them';
  return null;
}

/* current game */
export function loadRows(): Row[] {
  const v = read<unknown>(ROWS_KEY, []);
  return Array.isArray(v) ? (v as Row[]) : [];
}
export function saveRows(rows: Row[]): void {
  write(ROWS_KEY, rows);
  if (rows.length && !read<number | null>(STARTED_KEY, null)) write(STARTED_KEY, Date.now());
  if (!rows.length) write(STARTED_KEY, null);
}

/* history */
export function loadHistory(): GameRecord[] {
  const v = read<unknown>(HISTORY_KEY, []);
  return Array.isArray(v) ? (v as GameRecord[]) : [];
}
export function saveHistory(games: GameRecord[]): void {
  write(HISTORY_KEY, games);
}

/** Move the current game into history (newest first). Does nothing for an empty game. */
export function archiveGame(rows: Row[]): void {
  if (!rows.length) return;
  const now = Date.now();
  const started = read<number | null>(STARTED_KEY, null) ?? now;
  const game: GameRecord = {
    id: String(now),
    started,
    ended: now,
    us: sum(rows, 0),
    them: sum(rows, 1),
    rows,
    winner: winnerOf(rows),
  };
  saveHistory([game, ...loadHistory()]);
}

const dateFmt = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const timeFmt = new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { hour: 'numeric', minute: '2-digit' });
export const formatDate = (t: number) => dateFmt.format(t);
export const formatTime = (t: number) => timeFmt.format(t);
