import { supabaseCalendar } from './supabase';
import type { CalendarSource } from './types';

// Select the calendar adapter used by Time Planner here.
export const calendarSource: CalendarSource = supabaseCalendar;

export * from './types';
export * from './openBlocks';
