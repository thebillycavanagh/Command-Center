# Time Planner

Time Planner calculates availability from the existing Supabase `agenda_events` table and matches unfinished tasks from the existing `tasks` table using their nullable `duration_minutes`. No database migration is required for duration estimates. Manual priority overrides require the migration described in src/lib/task-priority/README.md. Completed tasks are excluded, and tasks without an estimate appear separately.

Working hours, working days, and the lookahead window are configured in `TIME_PLANNER_CONFIG` in `openBlocks.ts`. Defaults are 8 AM–8 PM in the browser's local time zone, every day, for 14 days including today. Each open block is a continuous gap and does not span multiple days.

## Replace the calendar source

Implement `CalendarSource` from `types.ts`:

```ts
import type { BusyInterval, CalendarSource, TimeRange } from './types';

export const googleCalendar: CalendarSource = {
  id: 'google',
  label: 'Google Calendar',
  async listBusy(range: TimeRange, signal?: AbortSignal): Promise<BusyInterval[]> {
    // Call an authenticated server endpoint that queries Google Calendar.
    // Convert its events to { start: Date, end: Date }, including all-day events.
    throw new Error('Not implemented');
  },
};
```

Replace the `calendarSource`, in `index.ts`. The planner and its UI do not need to change. Keep OAuth credentials and provider secrets on the server. Throw an error if calendar data cannot be loaded so the planner does not report unknown time as free.

The Supabase adapter interprets agenda dates and times as local time. It supports 24-hour and AM/PM times. Untimed or unrecognized events block the whole day; an event with only a start time blocks the rest of that day. An end time earlier than the start time is treated as an overnight event.
