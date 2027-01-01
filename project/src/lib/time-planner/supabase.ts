import { supabase, supabaseConfigured } from '@/lib/supabase';
import type { AgendaEvent } from '@/lib/types';
import { atLocalTime, localDate } from './openBlocks';
import type { BusyInterval, CalendarSource, TimeRange } from './types';

function parseTime(value: string | null): number | null {
  if (!value || !value.trim()) return null;
  const m = value.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?\s*(AM|PM)?$/i);
  if (!m) return null;
  let hour = Number(m[1]);
  const minute = Number(m[2]);
  if (minute > 59) return null;
  if (m[4]) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (m[4].toUpperCase() === 'PM' ? 12 : 0);
  } else if (hour > 24 || (hour === 24 && minute !== 0)) {
    return null;
  }
  return hour * 60 + minute;
}

export function agendaToBusy(event: Pick<AgendaEvent, 'event_date' | 'start_time' | 'end_time'>): BusyInterval {
  const match = event.event_date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new Error('An agenda event has an invalid date. Check your calendar.');
  const y = Number(match[1]), m = Number(match[2]) - 1, d = Number(match[3]);
  const time = (minutes: number) => atLocalTime(y, m, d, minutes);
  const start = parseTime(event.start_time);
  const end = parseTime(event.end_time);
  const noStart = !event.start_time?.trim();
  const noEnd = !event.end_time?.trim();

  // Untimed or unrecognized events conservatively block the whole day.
  if ((start === null && !noStart) || (end === null && !noEnd) || (start === null && end === null)) {
    return { start: time(0), end: time(24 * 60) };
  }
  if (start === null) return { start: time(0), end: time(end as number) };
  if (end === null || end === start) return { start: time(start), end: time(24 * 60) };
  if (end < start) {
    // An end before the start means the event continues into the next day.
    return { start: time(start), end: new Date(y, m, d + 1, Math.floor(end / 60), end % 60) };
  }
  return { start: time(start), end: time(end) };
}

export const supabaseCalendar: CalendarSource = {
  id: 'supabase',
  label: 'Command Center agenda',
  async listBusy(range: TimeRange, signal?: AbortSignal): Promise<BusyInterval[]> {
    if (!supabaseConfigured) throw new Error('Connect Supabase to see open time from your agenda.');
    const previousDay = new Date(range.start.getFullYear(), range.start.getMonth(), range.start.getDate() - 1);
    const lastDay = new Date(range.end.getTime() - 1);
    const events: AgendaEvent[] = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      if (signal?.aborted) throw new DOMException('Request cancelled', 'AbortError');
      let query = supabase.from('agenda_events')
        .select('id,title,event_date,start_time,end_time,location,category')
        .gte('event_date', localDate(previousDay))
        .lte('event_date', localDate(lastDay))
        .order('event_date').order('id')
        .range(offset, offset + pageSize - 1);
      if (signal) query = query.abortSignal(signal);
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      const page = (data ?? []) as AgendaEvent[];
      events.push(...page);
      if (page.length < pageSize) break;
    }
    return events.map(agendaToBusy).filter((b) => b.start < range.end && b.end > range.start);
  },
};
