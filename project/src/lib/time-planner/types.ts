export interface BusyInterval {
  start: Date;
  end: Date;
}

export interface OpenBlock extends BusyInterval {
  durationMinutes: number;
}

export interface TimeRange {
  /** Inclusive start. */
  start: Date;
  /** Exclusive end. */
  end: Date;
}

/** Calendar adapters return every busy interval overlapping the requested range. */
export interface CalendarSource {
  readonly id: string;
  readonly label: string;
  listBusy(range: TimeRange, signal?: AbortSignal): Promise<BusyInterval[]>;
}
