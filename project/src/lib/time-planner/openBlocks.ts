import type { BusyInterval, OpenBlock, TimeRange } from './types';

export const DURATIONS = [15, 30, 45, 60, 90, 120, 150, 180] as const;

export const TIME_PLANNER_CONFIG = {
  /** Local time, as minutes after midnight. */
  workdayStart: 8 * 60,
  workdayEnd: 20 * 60,
  /** Includes today. Every day of the week is included by default. */
  lookaheadDays: 14,
  /** 0 = Sunday, 6 = Saturday. */
  workingDays: [0, 1, 2, 3, 4, 5, 6] as readonly number[],
  /** Round the current time up to this number of minutes. */
  startIncrement: 5,
};

export type PlannerConfig = typeof TIME_PLANNER_CONFIG;

export function localDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function atLocalTime(year: number, month: number, day: number, minutes: number): Date {
  return new Date(year, month, day, Math.floor(minutes / 60), minutes % 60, 0, 0);
}

export function planningRange(now: Date, config: PlannerConfig = TIME_PLANNER_CONFIG): TimeRange {
  return {
    start: new Date(now),
    end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + config.lookaheadDays),
  };
}

export function findOpenBlocks(
  busy: readonly BusyInterval[],
  durationMinutes: number,
  now: Date,
  config: PlannerConfig = TIME_PLANNER_CONFIG,
): OpenBlock[] {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) return [];
  const merged: { start: number; end: number }[] = [];
  const sorted = busy
    .map((b) => ({ start: b.start.getTime(), end: b.end.getTime() }))
    .filter((b) => Number.isFinite(b.start) && Number.isFinite(b.end) && b.end > b.start)
    .sort((a, b) => a.start - b.start);

  for (const interval of sorted) {
    const last = merged[merged.length - 1];
    if (last && interval.start <= last.end) last.end = Math.max(last.end, interval.end);
    else merged.push({ ...interval });
  }

  const earliest = new Date(now);
  earliest.setSeconds(0, 0);
  const increment = Math.max(1, config.startIncrement);
  if (earliest.getTime() < now.getTime()) earliest.setMinutes(earliest.getMinutes() + 1);
  const remainder = earliest.getMinutes() % increment;
  if (remainder !== 0) earliest.setMinutes(earliest.getMinutes() + increment - remainder);

  const result: OpenBlock[] = [];
  for (let day = 0; day < config.lookaheadDays; day++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day);
    if (!config.workingDays.includes(date.getDay())) continue;
    const dayStart = atLocalTime(date.getFullYear(), date.getMonth(), date.getDate(), config.workdayStart).getTime();
    const dayEnd = atLocalTime(date.getFullYear(), date.getMonth(), date.getDate(), config.workdayEnd).getTime();
    let cursor = Math.max(dayStart, earliest.getTime());
    if (cursor >= dayEnd) continue;

    const add = (start: number, end: number) => {
      if (end - start >= durationMinutes * 60_000) {
        result.push({ start: new Date(start), end: new Date(end), durationMinutes: Math.floor((end - start) / 60_000) });
      }
    };

    for (const interval of merged) {
      if (interval.end <= cursor) continue;
      if (interval.start >= dayEnd) break;
      if (interval.start > cursor) add(cursor, interval.start);
      cursor = Math.max(cursor, interval.end);
      if (cursor >= dayEnd) break;
    }
    if (cursor < dayEnd) add(cursor, dayEnd);
  }
  return result;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} hr ${rest} min` : `${hours} hr`;
}
