import { Clipboard } from '@angular/cdk/clipboard';
import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
  TemplateRef,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormControl, FormRecord, ReactiveFormsModule } from '@angular/forms';
import { MatBottomSheet, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { environment } from '../../../environments/environment';
import { TravelApi } from '../../core/api/travel-api';
import { BookingHistory } from '../../core/state/booking-history';
import { JsonHighlightPipe, MethodBadge, PageHeader, StatusBadge } from '../../shared/ui';
import { compactViewport } from '../../shared/viewport';
import { forkJoin } from 'rxjs';

import { addDays, toIsoDate, today } from '../../shared/dates';
import { EndpointDef, ENDPOINTS, ExampleIds, FALLBACK_IDS, Scenario, SCENARIOS } from './endpoints';

interface ExplorerResponse {
  status: number;
  statusText: string;
  durationMs: number;
  sizeBytes: number;
  headers: { name: string; value: string }[];
  body: string;
}

/** Interactive console: pick an endpoint, fill its parameters, send the request and inspect the response. */
@Component({
  selector: 'app-explorer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTabsModule,
    MatTooltipModule,
    PageHeader,
    MethodBadge,
    StatusBadge,
    JsonHighlightPipe,
  ],
  templateUrl: './explorer.html',
  styleUrl: './explorer.scss',
})
export class ExplorerPage implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly api = inject(TravelApi);
  private readonly history = inject(BookingHistory);
  private readonly clipboard = inject(Clipboard);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly bottomSheet = inject(MatBottomSheet);
  private requestSubscription?: Subscription;
  private pickerRef?: MatBottomSheetRef;

  /** On phones and tablets the endpoint list moves to a bottom sheet. */
  protected readonly compact = compactViewport('(max-width: 959.98px)');

  protected readonly groups = groupBy(ENDPOINTS, (e) => e.group);
  protected readonly scenarios = SCENARIOS;

  protected readonly selected = signal<EndpointDef>(ENDPOINTS[0]);
  private exampleIds: ExampleIds = FALLBACK_IDS;
  protected params = new FormRecord<FormControl<string>>({});
  protected readonly body = new FormControl('', { nonNullable: true });
  /** Bumped on every form change, so computed values that read the forms are refreshed. */
  private readonly formVersion = signal(0);

  protected readonly sending = signal(false);
  protected readonly response = signal<ExplorerResponse | null>(null);
  protected readonly bodyError = signal<string | null>(null);
  protected readonly createdReference = computed(() => {
    const response = this.response();
    if (!response || response.status !== 201) return null;
    try {
      return (JSON.parse(response.body) as { reference?: string }).reference ?? null;
    } catch {
      return null;
    }
  });

  protected readonly requestUrl = computed(() => {
    this.formVersion();
    return this.buildUrl(this.selected(), this.params.getRawValue());
  });

  protected readonly curl = computed(() => {
    this.formVersion();
    const endpoint = this.selected();
    const url = `${environment.apiPublicUrl}${this.requestUrl()}`;
    const parts = [`curl -i -X ${endpoint.method} '${url}'`];
    if (endpoint.body) {
      parts.push(`-H 'Content-Type: application/json'`);
      parts.push(`-d '${compactJson(this.body.value).replace(/'/g, `'\\''`)}'`);
    }
    return parts.join(' \\\n  ');
  });

  ngOnInit(): void {
    this.body.valueChanges.subscribe(() => this.formVersion.update((v) => v + 1));
    const op = this.route.snapshot.queryParamMap.get('op');
    this.select(ENDPOINTS.find((e) => e.id === op) ?? ENDPOINTS[0], false);
    this.loadExampleIds();
  }

  /** Finds a real flight and hotel, so the examples work against any database. */
  private loadExampleIds(): void {
    forkJoin({
      flights: this.api.searchFlights(
        // Same seats, guests and rooms as the booking examples, so they do not hit a 409
        { origin: 'PMI', destination: 'MAD', date: toIsoDate(addDays(today(), 7)), passengers: 2 },
        { log: false },
      ),
      hotels: this.api.searchHotels(
        {
          city: 'Palma',
          checkIn: toIsoDate(addDays(today(), 14)),
          checkOut: toIsoDate(addDays(today(), 17)),
          guests: 2,
          rooms: 1,
        },
        { log: false },
      ),
    }).subscribe({
      next: ({ flights, hotels }) => {
        this.exampleIds = {
          flightId: flights[0]?.id ?? FALLBACK_IDS.flightId,
          hotelId: hotels[0]?.id ?? FALLBACK_IDS.hotelId,
        };
        // Refresh the examples on screen, unless the user has already edited them
        if (this.params.pristine && this.body.pristine && !this.response() && !this.sending()) {
          this.select(this.selected(), false);
        }
      },
      error: () => undefined,
    });
  }

  protected openPicker(template: TemplateRef<unknown>): void {
    this.pickerRef = this.bottomSheet.open(template, { panelClass: 'endpoint-sheet' });
  }

  protected closePicker(): void {
    this.pickerRef?.dismiss();
    this.pickerRef = undefined;
  }

  protected select(endpoint: EndpointDef, updateUrl = true): void {
    this.requestSubscription?.unsubscribe();
    this.sending.set(false);
    this.selected.set(endpoint);
    this.response.set(null);
    this.bodyError.set(null);

    const lastReference = this.history.items()[0]?.reference ?? 'TS-XXXXXX';
    const controls: Record<string, FormControl<string>> = {};
    for (const param of endpoint.params) {
      const example =
        param.name === 'reference' ? lastReference : (param.example?.(this.exampleIds) ?? '');
      controls[param.name] = new FormControl(example, { nonNullable: true });
    }
    this.params = new FormRecord(controls);
    this.params.valueChanges.subscribe(() => this.formVersion.update((v) => v + 1));
    this.body.setValue(
      endpoint.body ? JSON.stringify(endpoint.body(this.exampleIds), null, 2) : '',
    );
    this.formVersion.update((v) => v + 1);

    if (updateUrl) {
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { op: endpoint.id },
        replaceUrl: true,
      });
    }
  }

  protected loadScenario(scenario: Scenario): void {
    const endpoint = ENDPOINTS.find((e) => e.id === scenario.endpoint)!;
    this.select(endpoint);
    if (scenario.values) this.params.patchValue(scenario.values);
    if (scenario.body) this.body.setValue(JSON.stringify(scenario.body(this.exampleIds), null, 2));
  }

  protected reset(): void {
    this.select(this.selected(), false);
  }

  protected send(): void {
    const endpoint = this.selected();
    let body: unknown = null;
    if (endpoint.body) {
      try {
        body = JSON.parse(this.body.value || 'null');
        this.bodyError.set(null);
      } catch (error) {
        this.bodyError.set(`El cuerpo no es JSON válido: ${(error as Error).message}`);
        return;
      }
    }

    this.requestSubscription?.unsubscribe();
    this.sending.set(true);
    const startedAt = performance.now();
    this.requestSubscription = this.http
      .request(endpoint.method, this.api.url(this.requestUrl()), {
        body,
        observe: 'response',
        responseType: 'text',
      })
      .subscribe({
        next: (res) => this.show(res, performance.now() - startedAt),
        error: (err: HttpErrorResponse) => this.show(err, performance.now() - startedAt),
      });
  }

  protected copy(text: string, what: string): void {
    this.clipboard.copy(text);
    this.snackBar.open(`${what} copiado`, undefined, { duration: 2000 });
  }

  protected isRequired(name: string): boolean {
    return !!this.selected().params.find((p) => p.name === name)?.required;
  }

  private show(res: HttpResponse<string> | HttpErrorResponse, durationMs: number): void {
    const text =
      res instanceof HttpResponse
        ? (res.body ?? '')
        : typeof res.error === 'string'
          ? res.error
          : '';
    this.response.set({
      status: res.status,
      statusText: res.statusText,
      durationMs: Math.round(durationMs),
      sizeBytes: new TextEncoder().encode(text).length,
      headers: res.headers.keys().map((name) => ({ name, value: res.headers.get(name) ?? '' })),
      body: text,
    });
    this.sending.set(false);
  }

  private buildUrl(endpoint: EndpointDef, values: Record<string, string>): string {
    let path = endpoint.path;
    const query = new URLSearchParams();
    for (const param of endpoint.params) {
      const value = (values[param.name] ?? '').trim();
      if (param.in === 'path') {
        path = path.replace(`{${param.name}}`, encodeURIComponent(value) || `{${param.name}}`);
      } else if (value) {
        query.set(param.name, value);
      }
    }
    const qs = query.toString();
    return qs ? `${path}?${qs}` : path;
  }
}

function groupBy<T, K extends string>(
  items: readonly T[],
  key: (item: T) => K,
): { name: K; items: T[] }[] {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const k = key(item);
    groups.set(k, [...(groups.get(k) ?? []), item]);
  }
  return [...groups].map(([name, list]) => ({ name, items: list }));
}

function compactJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text));
  } catch {
    return text;
  }
}
