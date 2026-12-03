import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { ApiLogEntry, ApiLogStore } from '../../core/http/api-log.store';
import {
  EmptyState,
  JsonHighlightPipe,
  MethodBadge,
  PageHeader,
  StatusBadge,
} from '../../shared/ui';

type Filter = 'all' | 'errors';

/** Every call this app has made to the API in this session, like the browser's network tab. */
@Component({
  selector: 'app-activity',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    PageHeader,
    MethodBadge,
    StatusBadge,
    EmptyState,
    JsonHighlightPipe,
  ],
  template: `
    <app-page-header
      heading="Actividad"
      subtitle="Todas las llamadas que esta aplicación ha hecho al API en esta sesión, con su respuesta y tiempo."
    />

    @if (log.count()) {
      <div class="toolbar">
        <div class="stats">
          <span class="stat"
            ><strong>{{ log.count() }}</strong> peticiones</span
          >
          <span class="stat"
            ><strong>{{ log.errorCount() }}</strong> con error</span
          >
          @if (averageMs() !== null) {
            <span class="stat"
              ><strong>{{ averageMs() }} ms</strong> de media</span
            >
          }
        </div>
        <div class="actions">
          <mat-button-toggle-group
            [value]="filter()"
            (change)="filter.set($event.value)"
            hideSingleSelectionIndicator
          >
            <mat-button-toggle value="all">Todas</mat-button-toggle>
            <mat-button-toggle value="errors">Errores</mat-button-toggle>
          </mat-button-toggle-group>
          <button mat-stroked-button (click)="log.clear(); expanded.set(null)">
            <mat-icon>delete_sweep</mat-icon>
            Vaciar
          </button>
        </div>
      </div>

      <div class="panel table" role="table" aria-label="Peticiones al API">
        <div class="row head" role="row">
          <span role="columnheader">Hora</span>
          <span role="columnheader">Método</span>
          <span role="columnheader">URL</span>
          <span role="columnheader">Estado</span>
          <span role="columnheader" class="right">Tiempo</span>
        </div>
        @for (entry of visible(); track entry.id) {
          <button
            type="button"
            class="row"
            role="row"
            [class.open]="expanded() === entry.id"
            [attr.aria-expanded]="expanded() === entry.id"
            (click)="toggle(entry)"
          >
            <span role="cell" class="mono muted">{{ entry.startedAt | date: 'HH:mm:ss' }}</span>
            <span role="cell"><app-method-badge [method]="entry.method" /></span>
            <span role="cell" class="mono url">{{ entry.url }}</span>
            <span role="cell">
              @if (entry.state === 'cancelled') {
                <span class="chip">cancelada</span>
              } @else {
                <app-status-badge [status]="entry.status" [pending]="entry.state === 'pending'" />
              }
            </span>
            <span role="cell" class="mono right">{{
              entry.durationMs !== null ? entry.durationMs + ' ms' : '…'
            }}</span>
          </button>
          @if (expanded() === entry.id) {
            <div class="details" role="row">
              @if (entry.requestBody) {
                <div>
                  <h3>Petición</h3>
                  <pre class="code-block" [innerHTML]="entry.requestBody | jsonHighlight"></pre>
                </div>
              }
              <div>
                <h3>Respuesta</h3>
                <pre class="code-block" [innerHTML]="entry.responseBody | jsonHighlight"></pre>
              </div>
            </div>
          }
        } @empty {
          <p class="muted none">No hay peticiones con error.</p>
        }
      </div>
    } @else {
      <app-empty-state
        icon="monitor_heart"
        heading="Aún no hay peticiones"
        message="Busca vuelos u hoteles, haz una reserva o usa el Explorador: cada llamada al API aparecerá aquí."
      >
        <a mat-flat-button routerLink="/explorer">Abrir el Explorador</a>
      </app-empty-state>
    }
  `,
  styles: `
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }
    .stats {
      display: flex;
      gap: 20px;
      flex-wrap: wrap;
      color: var(--mat-sys-on-surface-variant);
    }
    .stat strong {
      color: var(--mat-sys-on-surface);
    }
    .actions {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .table {
      padding: 0;
      overflow: hidden;
    }
    .row {
      display: grid;
      grid-template-columns: 90px 80px minmax(0, 1fr) 150px 80px;
      gap: 12px;
      align-items: center;
      box-sizing: border-box;
      width: 100%;
      padding: 10px 16px;
      border: 0;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
      background: none;
      color: inherit;
      font: inherit;
      font-size: 0.85rem;
      text-align: left;
      cursor: pointer;
    }
    button.row:hover,
    .row.open {
      background: var(--mat-sys-surface-container);
    }
    .head {
      cursor: default;
      font-size: 0.72rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--mat-sys-on-surface-variant);
      background: var(--mat-sys-surface-container-low);
    }
    .url {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .right {
      text-align: right;
    }
    .details {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 16px;
      padding: 16px;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
      background: var(--mat-sys-surface-container-low);
    }
    h3 {
      margin: 0 0 8px;
      font: var(--mat-sys-title-small);
    }
    .none {
      padding: 16px;
      margin: 0;
    }
    @media (max-width: 699.98px) {
      .row {
        grid-template-columns: 70px minmax(0, 1fr) 110px;
      }
      .row > :nth-child(1),
      .row > :nth-child(5) {
        display: none;
      }
    }
  `,
})
export class ActivityPage {
  protected readonly log = inject(ApiLogStore);
  protected readonly filter = signal<Filter>('all');
  protected readonly expanded = signal<number | null>(null);

  protected readonly visible = computed(() => {
    const entries = this.log.entries();
    return this.filter() === 'errors'
      ? entries.filter((e) => e.status !== null && (e.status === 0 || e.status >= 400))
      : entries;
  });

  protected readonly averageMs = computed(() => {
    const done = this.log.entries().filter((e) => e.durationMs !== null && e.state === 'done');
    if (!done.length) return null;
    return Math.round(done.reduce((sum, e) => sum + e.durationMs!, 0) / done.length);
  });

  protected toggle(entry: ApiLogEntry): void {
    this.expanded.update((id) => (id === entry.id ? null : entry.id));
  }
}
