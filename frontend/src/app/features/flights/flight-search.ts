import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { ApiError } from '../../core/api/api-error';
import { Booking, FlightOffer, FlightSearchParams, FlightSort } from '../../core/api/models';
import { TravelApi } from '../../core/api/travel-api';
import { AIRPORTS, airport, destinationsFrom } from '../../core/catalog';
import { BookingHistory } from '../../core/state/booking-history';
import { addDays, parseIsoDate, toIsoDate, today } from '../../shared/dates';
import { errorMessage } from '../../shared/form-errors';
import { DurationPipe, EmptyState, PageHeader, ProblemAlert, SearchSummary } from '../../shared/ui';
import { compactViewport } from '../../shared/viewport';
import { BookFlightDialog } from './book-flight-dialog';

@Component({
  selector: 'app-flight-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    MatButtonModule,
    MatButtonToggleModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTooltipModule,
    PageHeader,
    ProblemAlert,
    EmptyState,
    DurationPipe,
    SearchSummary,
  ],
  templateUrl: './flight-search.html',
  styleUrl: './flight-search.scss',
})
export class FlightSearchPage implements OnInit {
  private readonly api = inject(TravelApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly history = inject(BookingHistory);
  private readonly destroyRef = inject(DestroyRef);
  private searchSubscription?: Subscription;

  protected readonly airports = AIRPORTS;
  protected readonly minDate = today();
  protected readonly maxDate = addDays(today(), 365);
  protected readonly errorMessage = errorMessage;

  protected readonly form = new FormGroup({
    origin: new FormControl('PMI', { nonNullable: true, validators: [Validators.required] }),
    destination: new FormControl('MAD', { nonNullable: true, validators: [Validators.required] }),
    date: new FormControl<Date | null>(addDays(today(), 7), [Validators.required]),
    passengers: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(9)],
    }),
    maxPrice: new FormControl<number | null>(null, [Validators.min(1)]),
    sort: new FormControl<FlightSort>('PRICE', { nonNullable: true }),
  });

  private readonly origin = toSignal(this.form.controls.origin.valueChanges, {
    initialValue: this.form.controls.origin.value,
  });
  protected readonly destinations = computed(() => destinationsFrom(this.origin()));

  /** On a phone the form folds into a summary once there are results. */
  protected readonly compact = compactViewport();
  protected readonly editing = signal(false);

  protected readonly loading = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly results = signal<FlightOffer[] | null>(null);
  protected readonly lastQuery = signal<FlightSearchParams | null>(null);

  protected readonly cheapestId = computed(
    () => minBy(this.results(), (o) => o.pricePerPassenger)?.id,
  );
  protected readonly fastestId = computed(
    () => minBy(this.results(), (o) => o.durationMinutes)?.id,
  );
  protected readonly lowestPrice = computed(
    () => minBy(this.results(), (o) => o.pricePerPassenger)?.pricePerPassenger,
  );

  ngOnInit(): void {
    // Keep the destination valid for the selected origin
    this.form.controls.origin.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((origin) => {
        const options = destinationsFrom(origin);
        if (!options.some((a) => a.code === this.form.controls.destination.value)) {
          this.form.controls.destination.setValue(options[0]?.code ?? '');
        }
      });

    // Changing the order asks the API again: sorting is done on the server
    this.form.controls.sort.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.results()) this.search();
    });

    // A search can be shared by URL: /flights?origin=PMI&destination=MAD&date=2030-01-15&passengers=2
    const query = this.route.snapshot.queryParamMap;
    const date = parseIsoDate(query.get('date'));
    if (query.get('origin') && query.get('destination') && date) {
      // Origin first: it resets the destination options
      this.form.patchValue({
        origin: query.get('origin')!.toUpperCase(),
        date,
        passengers: Number(query.get('passengers') ?? 1) || 1,
        maxPrice: query.get('maxPrice') ? Number(query.get('maxPrice')) : null,
        sort: (query.get('sort') as FlightSort | null) ?? 'PRICE',
      });
      this.form.controls.destination.setValue(query.get('destination')!.toUpperCase());
      this.search();
    }
  }

  protected swap(): void {
    const { origin, destination } = this.form.getRawValue();
    this.form.controls.origin.setValue(destination);
    this.form.controls.destination.setValue(origin);
  }

  protected search(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.editing.set(false);
    const value = this.form.getRawValue();
    const params: FlightSearchParams = {
      origin: value.origin,
      destination: value.destination,
      date: toIsoDate(value.date!),
      passengers: value.passengers,
      maxPrice: value.maxPrice || null,
      sort: value.sort,
    };
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...params, maxPrice: params.maxPrice ?? null },
      replaceUrl: true,
    });

    this.searchSubscription?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);
    this.lastQuery.set(params);
    this.searchSubscription = this.api.searchFlights(params).subscribe({
      next: (offers) => {
        this.results.set(offers);
        this.loading.set(false);
      },
      error: (error: ApiError) => {
        this.error.set(error);
        this.results.set(null);
        this.loading.set(false);
      },
    });
  }

  protected book(offer: FlightOffer): void {
    this.dialog
      .open(BookFlightDialog, { data: { offer }, width: '560px', maxWidth: '95vw' })
      .afterClosed()
      .subscribe((booking?: Booking) => {
        if (!booking) return;
        this.history.remember(booking);
        this.snackBar.open(`Reserva confirmada: ${booking.reference}`, 'OK', { duration: 5000 });
        void this.router.navigate(['/bookings', booking.reference]);
      });
  }

  protected cityOf(code: string): string {
    return airport(code)?.city ?? code;
  }
}

function minBy<T>(items: T[] | null, key: (item: T) => number): T | undefined {
  if (!items?.length) return undefined;
  return items.reduce((best, item) => (key(item) < key(best) ? item : best));
}
