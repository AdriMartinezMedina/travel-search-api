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
        <dl class="stats">
          <div class="stat">
            <dt>{{ log.count() === 1 ? 'petición' : 'peticiones' }}</dt>
            <dd>{{ log.count() }}</dd>
          </div>
          <div class="stat" [class.has-errors]="log.errorCount() > 0">
            <dt>con error</dt>
            <dd>{{ log.errorCount() }}</dd>
          </div>
          @if (averageMs() !== null) {
            <div class="stat">
              <dt>de media</dt>
              <dd>{{ averageMs() }} ms</dd>
            </div>
          }
        </dl>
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
              <div class="console">
                @if (entry.requestBody) {
                  <section>
                    <h3>Petición</h3>
                    <pre class="code-block" [innerHTML]="entry.requestBody | jsonHighlight"></pre>
                  </section>
                }
                <section>
                  <h3>Respuesta</h3>
                  <pre class="code-block" [innerHTML]="entry.responseBody | jsonHighlight"></pre>
                </section>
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
      gap: 16px;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    .stats {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: 0;
    }
    .stat {
      display: flex;
      flex-direction: row-reverse;
      align-items: baseline;
      gap: 8px;
      padding: 10px 16px;
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 12px;
      background: var(--mat-sys-surface-container-lowest);

      dd {
        margin: 0;
        font: 600 1.375rem/1.1 var(--app-display);
      }
      dt {
        font-size: 0.82rem;
        color: var(--mat-sys-on-surface-variant);
      }
      &.has-errors dd {
        color: var(--app-rust);
      }
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
    }
    .table {
      padding: 0;
      overflow: hidden;
    }
    .row {
      display: grid;
      grid-template-columns: 96px 84px minmax(0, 1fr) 150px 84px;
      gap: 16px;
      align-items: center;
      box-sizing: border-box;
      width: 100%;
      min-height: 52px;
      padding: 8px 22px;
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
      background: var(--mat-sys-surface-container-low);
    }
    button.row:focus-visible {
      outline: 2px solid var(--mat-sys-primary);
      outline-offset: -2px;
    }
    .head {
      min-height: 0;
      padding-block: 14px;
      cursor: default;
      font-size: 0.69rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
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
      padding: 4px 22px 20px;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
      background: var(--mat-sys-surface-container-low);
    }
    /* The bodies read like a console, in both themes */
    .console {
      color-scheme: dark;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 16px;
      padding: 16px 18px 18px;
      border: 1px solid light-dark(transparent, #243044);
      border-radius: 14px;
      background: var(--app-ink);

      section {
        min-width: 0;
      }
      .code-block {
        padding: 0;
        border-radius: 0;
        background: transparent;
      }
    }
    h3 {
      margin: 0 0 10px;
      font: 600 0.82rem var(--mat-sys-body-medium-font);
      color: #e6ecf5;
    }
    .none {
      padding: 16px 22px;
      margin: 0;
    }
    /* Tablet: the same table with tighter columns */
    @media (min-width: 600px) and (max-width: 959.98px) {
      .row {
        grid-template-columns: 76px 72px minmax(0, 1fr) 118px 68px;
        gap: 12px;
        padding-inline: 18px;
      }
      .details {
        padding-inline: 18px;
      }
    }
    /* Phone: three stat cards and one card per request */
    @media (max-width: 599.98px) {
      .toolbar {
        gap: 12px;
        margin-bottom: 16px;
      }
      .stats {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        width: 100%;
      }
      .stat {
        flex-direction: column;
        align-items: flex-start;
        gap: 4px;
        padding: 12px 14px;
        border-radius: 14px;
      }
      .actions {
        width: 100%;
        mat-button-toggle-group {
          flex: 1;
        }
        mat-button-toggle {
          flex: 1;
        }
      }
      .table {
        display: grid;
        gap: 10px;
        border: 0;
        background: none;
        overflow: visible;
      }
      .head {
        display: none;
      }
      .row {
        grid-template-columns: auto auto minmax(0, 1fr) auto;
        grid-template-areas:
          'method status time ms'
          'url url url url';
        gap: 8px;
        padding: 12px 14px;
        border: 1px solid var(--mat-sys-outline-variant);
        border-radius: var(--app-radius);
        background: var(--mat-sys-surface-container-lowest);
      }
      .row > :nth-child(1) {
        grid-area: time;
        justify-self: end;
        font-size: 0.75rem;
      }
      .row > :nth-child(2) {
        grid-area: method;
      }
      .row > :nth-child(3) {
        grid-area: url;
      }
      .row > :nth-child(4) {
        grid-area: status;
      }
      .row > :nth-child(5) {
        grid-area: ms;
        font-size: 0.75rem;
        color: var(--mat-sys-on-surface-variant);
      }
      .url {
        white-space: normal;
        overflow-wrap: anywhere;
        font-size: 0.8rem;
        line-height: 1.5;
      }
      .row.open {
        border-bottom: 0;
        border-radius: var(--app-radius) var(--app-radius) 0 0;
      }
      .details {
        margin-top: -10px;
        padding: 0 14px 14px;
        border: 1px solid var(--mat-sys-outline-variant);
        border-top: 0;
        border-radius: 0 0 var(--app-radius) var(--app-radius);
      }
      .console {
        padding: 14px;
        border-radius: 12px;
      }
      .none {
        padding: 16px 4px;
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
