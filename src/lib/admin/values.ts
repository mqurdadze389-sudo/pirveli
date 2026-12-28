import { gelToTetri, tetriToGel } from "@/lib/money";

/** Georgia is UTC+4 all year; the server may run in another zone, so it is always spelled out. */
const OFFSET_MS = 4 * 60 * 60 * 1000;

const dateFormat = new Intl.DateTimeFormat("ka-GE", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tbilisi" });
export const formatDate = (d: Date) => dateFormat.format(d);

/** Date → "2026-03-05T14:30:00" Tbilisi time, the form <input type="datetime-local"> takes. */
export const toLocalInput = (d: Date) => new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 19);

/** "2026-03-05" or "2026-03-05T14:30" in Tbilisi time → Date, or null. */
export function parseLocal(s: string): Date | null {
  if (!/^\d{4}-\d\d-\d\d(T\d\d:\d\d(:\d\d)?)?$/.test(s)) return null;
  const d = new Date(`${s.includes("T") ? s : `${s}T00:00`}+04:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function parseNumber(s: string): number | null {
  const n = s.trim().replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(n) ? Number(n) : null;
}

/** "12,50" lari → 1250 tetri, or null. */
export function parseMoney(s: string): number | null {
  const n = s.trim().replace(",", ".");
  return /^\d+(\.\d{1,2})?$/.test(n) ? gelToTetri(Number(n)) : null;
}

export const moneyInput = (tetri: number) => String(tetriToGel(tetri));

export const isId = (s: string) => /^[a-f\d]{24}$/i.test(s);

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(1)} KB` : `${(kb / 1024).toFixed(1)} MB`;
}
