import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  Pipe,
  PipeTransform,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { ApiError } from '../core/api/api-error';
import { formatDuration } from './dates';

/** HTTP method as a coloured tag: GET, POST, DELETE... */
@Component({
  selector: 'app-method-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="method" [attr.data-method]="method()">{{ method() }}</span>`,
  styles: `
    .method {
      display: inline-block;
      min-width: 3.6em;
      padding: 2px 6px;
      border-radius: 6px;
      font: 600 0.7rem/1.5 var(--app-mono);
      text-align: center;
      letter-spacing: 0.02em;
      color: var(--mat-sys-on-surface-variant);
      background: var(--mat-sys-surface-container-high);
    }
    [data-method='GET'] {
      background: light-dark(#e8eefc, #1b2c55);
      color: light-dark(#163c96, #b8cdff);
    }
    [data-method='POST'] {
      background: light-dark(#e6f4ec, #123524);
      color: light-dark(#11603a, #9ee6c0);
    }
    [data-method='PUT'],
    [data-method='PATCH'] {
      background: light-dark(#fcede5, #3a1a12);
      color: light-dark(#8a3410, #ffb48a);
    }
    [data-method='DELETE'] {
      background: light-dark(#fde8e6, #3d1512);
      color: light-dark(#a3271b, #ffaca3);
    }
  `,
})
export class MethodBadge {
  readonly method = input.required<string>();
}

/** HTTP status code coloured by class (2xx, 4xx, 5xx...). */
@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="status" [attr.data-kind]="kind()">{{ label() }}</span>`,
  styles: `
    .status {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 999px;
      font: 600 0.75rem/1.4 var(--app-mono);
      background: var(--mat-sys-surface-container-high);
      color: var(--mat-sys-on-surface-variant);
    }
    [data-kind='ok'] {
      background: light-dark(#e6f4ec, #123524);
      color: light-dark(#11603a, #9ee6c0);
    }
    [data-kind='client'] {
      background: light-dark(#fcede5, #3a1a12);
      color: light-dark(#8a3410, #ffb48a);
    }
    [data-kind='error'] {
      background: light-dark(#fde8e6, #3d1512);
      color: light-dark(#a3271b, #ffaca3);
    }
  `,
})
export class StatusBadge {
  readonly status = input<number | null>(null);
  readonly pending = input(false);

  protected readonly kind = computed(() => {
    const s = this.status();
    if (this.pending() || s === null) return 'pending';
    if (s >= 200 && s < 400) return 'ok';
    if (s >= 400 && s < 500) return 'client';
    return 'error';
  });

  protected readonly label = computed(() => {
    const s = this.status();
    if (this.pending()) return '···';
    if (s === null) return '—';
    if (s === 0) return 'sin red';
    return `${s} ${STATUS_TEXT[s] ?? ''}`.trim();
  });
}

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  500: 'Server Error',
  502: 'Bad Gateway',
  503: 'Unavailable',
};

/** Title of a page, with the endpoints it uses, so the link with the API is always visible. */
@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MethodBadge],
  template: `
    <header class="page-header">
      <div>
        <h1>{{ heading() }}</h1>
        @if (subtitle()) {
          <p class="subtitle">{{ subtitle() }}</p>
        }
      </div>
      @if (endpoints().length) {
        <ul class="endpoints" aria-label="Endpoints usados en esta página">
          @for (endpoint of parsedEndpoints(); track endpoint.path + endpoint.method) {
            <li>
              <app-method-badge [method]="endpoint.method" />
              <code>{{ endpoint.path }}</code>
            </li>
          }
        </ul>
      }
    </header>
  `,
  styles: `
    .page-header {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 28px;
    }
    h1 {
      margin: 0;
      font: 600 clamp(2rem, 3.4vw, 2.5rem) / 1.05 var(--app-display);
      letter-spacing: -0.03em;
    }
    .subtitle {
      margin: 8px 0 0;
      font-size: 1rem;
      color: var(--mat-sys-on-surface-variant);
      max-width: 62ch;
    }
    .endpoints {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    @media (max-width: 599.98px) {
      .page-header {
        margin-bottom: 20px;
      }
      h1 {
        font-size: 1.9rem;
      }
      .subtitle {
        margin-top: 6px;
        font-size: 0.92rem;
        line-height: 1.45;
      }
      /* On a phone the endpoints stay in the Explorer and the Activity log */
      .endpoints {
        display: none;
      }
    }
    li {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px 5px 5px;
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: 999px;
      background: var(--mat-sys-surface-container-lowest);
      font-size: 0.78rem;
    }
  `,
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly subtitle = input<string>('');
  /** E.g. `GET /api/flights/search`. */
  readonly endpoints = input<string[]>([]);

  protected readonly parsedEndpoints = computed(() =>
    this.endpoints().map((e) => {
      const [method, path] = e.split(' ');
      return { method, path };
    }),
  );
}

/** Mobile: the search already made, in one line, with a button to change it. */
@Component({
  selector: 'app-search-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <section class="summary" aria-label="Búsqueda actual">
      <span class="icon" aria-hidden="true"
        ><mat-icon>{{ icon() }}</mat-icon></span
      >
      <span class="text">
        <strong>{{ heading() }}</strong>
        <span>{{ detail() }}</span>
      </span>
      <button type="button" (click)="edit.emit()">
        <mat-icon aria-hidden="true">edit</mat-icon>Editar
      </button>
    </section>
  `,
  styles: `
    .summary {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 12px 12px 14px;
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: var(--app-radius);
      background: var(--mat-sys-surface-container-lowest);
    }
    .icon {
      flex-shrink: 0;
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 11px;
      background: light-dark(#e8eefc, #2a3850);
      color: light-dark(#163c96, #d6e2ff);
    }
    .text {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 0.82rem;
      color: var(--mat-sys-on-surface-variant);
    }
    strong {
      font: 600 0.95rem var(--app-mono);
      color: var(--mat-sys-on-surface);
    }
    button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 44px;
      padding: 0 14px;
      border: 1px solid var(--mat-sys-outline);
      border-radius: 11px;
      background: transparent;
      color: var(--mat-sys-on-surface);
      font: 600 0.875rem var(--mat-sys-body-medium-font);
      cursor: pointer;
      mat-icon {
        width: 16px;
        height: 16px;
        font-size: 16px;
      }
    }
  `,
})
export class SearchSummary {
  readonly icon = input.required<string>();
  readonly heading = input.required<string>();
  readonly detail = input<string>('');
  readonly edit = output<void>();
}

/** An API error as the user sees it: heading, detail and the message of each invalid field. */
@Component({
  selector: 'app-problem-alert',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule, MatButtonModule, StatusBadge],
  template: `
    <div class="alert" role="alert" [attr.data-status]="error().status">
      <mat-icon class="icon">{{ error().status === 0 ? 'cloud_off' : 'error' }}</mat-icon>
      <div class="body">
        <div class="title">
          <strong>{{ error().heading }}</strong>
          <app-status-badge [status]="error().status" />
        </div>
        <p>{{ error().message }}</p>
        @if (fields().length) {
          <ul>
            @for (field of fields(); track field.name) {
              <li>
                <code>{{ field.name }}</code>: {{ field.message }}
              </li>
            }
          </ul>
        }
      </div>
      @if (retryable()) {
        <button mat-button (click)="retry.emit()">Reintentar</button>
      }
    </div>
  `,
  styles: `
    .alert {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      padding: 14px 16px;
      border-radius: 12px;
      background: var(--mat-sys-error-container);
      color: var(--mat-sys-on-error-container);
    }
    .alert[data-status='409'] {
      background: var(--app-rust-container);
      color: var(--app-rust);
    }
    .icon {
      flex-shrink: 0;
    }
    .body {
      flex: 1;
      min-width: 0;
    }
    .title {
      display: flex;
      gap: 8px;
      align-items: center;
      flex-wrap: wrap;
    }
    p {
      margin: 4px 0 0;
    }
    ul {
      margin: 8px 0 0;
      padding-left: 18px;
    }
    code {
      font-family: var(--app-mono);
      font-size: 0.85em;
    }
  `,
})
export class ProblemAlert {
  readonly error = input.required<ApiError>();
  readonly retryable = input(false);
  readonly retry = output<void>();

  protected readonly fields = computed(() =>
    Object.entries(this.error().fieldErrors).map(([name, message]) => ({ name, message })),
  );
}

/** Placeholder for "no results" and "nothing searched yet". */
@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatIconModule],
  template: `
    <div class="empty">
      <mat-icon>{{ icon() }}</mat-icon>
      <h2>{{ heading() }}</h2>
      <p>{{ message() }}</p>
      <ng-content />
    </div>
  `,
  styles: `
    .empty {
      display: grid;
      justify-items: center;
      gap: 6px;
      padding: 48px 24px;
      text-align: center;
      color: var(--mat-sys-on-surface-variant);
      border: 1px dashed var(--mat-sys-outline-variant);
      border-radius: 16px;
    }
    mat-icon {
      width: 40px;
      height: 40px;
      font-size: 40px;
      color: var(--mat-sys-primary);
    }
    h2 {
      margin: 6px 0 0;
      font: var(--mat-sys-title-medium);
      color: var(--mat-sys-on-surface);
    }
    p {
      margin: 0;
      max-width: 48ch;
    }
  `,
})
export class EmptyState {
  readonly icon = input('travel_explore');
  readonly heading = input.required<string>();
  readonly message = input('');
}

@Pipe({ name: 'duration' })
export class DurationPipe implements PipeTransform {
  transform(minutes: number | null | undefined): string {
    return minutes == null ? '' : formatDuration(minutes);
  }
}

/** Pretty-printed JSON with simple syntax colouring (the input is escaped first). */
@Pipe({ name: 'jsonHighlight' })
export class JsonHighlightPipe implements PipeTransform {
  transform(value: unknown): string {
    if (value === undefined || value === null || value === '')
      return '<span class="j-null">(sin cuerpo)</span>';
    const text = typeof value === 'string' ? tryPretty(value) : JSON.stringify(value, null, 2);
    return escapeHtml(text).replace(
      /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
      (match, str: string | undefined, colon: string | undefined, keyword: string | undefined) => {
        if (str)
          return colon
            ? `<span class="j-key">${str}</span>${colon}`
            : `<span class="j-str">${str}</span>`;
        if (keyword)
          return `<span class="j-${keyword === 'null' ? 'null' : 'bool'}">${match}</span>`;
        return `<span class="j-num">${match}</span>`;
      },
    );
  }
}

function tryPretty(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
