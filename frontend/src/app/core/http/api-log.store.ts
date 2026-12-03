import { computed, Injectable, signal } from '@angular/core';

export type ApiLogState = 'pending' | 'done' | 'cancelled';

export interface ApiLogEntry {
  id: number;
  method: string;
  url: string;
  requestBody: unknown;
  startedAt: Date;
  state: ApiLogState;
  /** HTTP status; 0 when the server could not be reached. */
  status: number | null;
  durationMs: number | null;
  responseBody: unknown;
}

/** In-memory log of the calls made to the API in this session, newest first. */
@Injectable({ providedIn: 'root' })
export class ApiLogStore {
  static readonly MAX_ENTRIES = 100;

  private readonly entriesSignal = signal<readonly ApiLogEntry[]>([]);
  private nextId = 1;

  readonly entries = this.entriesSignal.asReadonly();
  readonly count = computed(() => this.entriesSignal().length);
  readonly errorCount = computed(
    () =>
      this.entriesSignal().filter((e) => e.status !== null && (e.status === 0 || e.status >= 400))
        .length,
  );

  start(method: string, url: string, requestBody: unknown): number {
    const entry: ApiLogEntry = {
      id: this.nextId++,
      method,
      url,
      requestBody,
      startedAt: new Date(),
      state: 'pending',
      status: null,
      durationMs: null,
      responseBody: null,
    };
    this.entriesSignal.update((entries) => [entry, ...entries].slice(0, ApiLogStore.MAX_ENTRIES));
    return entry.id;
  }

  finish(id: number, status: number, responseBody: unknown, durationMs: number): void {
    this.patch(id, { state: 'done', status, responseBody, durationMs: Math.round(durationMs) });
  }

  cancel(id: number, durationMs: number): void {
    this.patch(id, { state: 'cancelled', durationMs: Math.round(durationMs) });
  }

  clear(): void {
    this.entriesSignal.set([]);
  }

  private patch(id: number, changes: Partial<ApiLogEntry>): void {
    this.entriesSignal.update((entries) =>
      entries.map((e) => (e.id === id ? { ...e, ...changes } : e)),
    );
  }
}
