import { Injectable, inject, signal } from '@angular/core';
import { defer, finalize, retry, Subscription, tap, timer } from 'rxjs';

import { TravelApi } from '../api/travel-api';

/**
 * `waking`: the first request after a while takes some seconds on the public demo
 * (the container starts the JVM and loads the data), so we keep retrying for a bit.
 */
export type HealthState = 'checking' | 'waking' | 'up' | 'down';

@Injectable({ providedIn: 'root' })
export class ApiHealth {
  private readonly api = inject(TravelApi);
  private subscription?: Subscription;

  readonly state = signal<HealthState>('checking');
  readonly latencyMs = signal<number | null>(null);
  readonly checkedAt = signal<Date | null>(null);

  check(retries = 8, retryDelayMs = 4000): void {
    this.subscription?.unsubscribe();
    this.state.set('checking');
    const slow = setTimeout(() => {
      if (this.state() === 'checking') this.state.set('waking');
    }, 2500);

    let startedAt = 0;
    this.subscription = defer(() => {
      startedAt = performance.now();
      return this.api.health();
    })
      .pipe(
        retry({
          count: retries,
          delay: () => {
            this.state.set('waking');
            return timer(retryDelayMs);
          },
        }),
        tap(() => this.latencyMs.set(Math.round(performance.now() - startedAt))),
        finalize(() => clearTimeout(slow)),
      )
      .subscribe({
        next: (health) => {
          this.state.set(health.status === 'UP' ? 'up' : 'down');
          this.checkedAt.set(new Date());
        },
        error: () => {
          this.state.set('down');
          this.latencyMs.set(null);
          this.checkedAt.set(new Date());
        },
      });
  }
}
