import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { ApiError } from '../../core/api/api-error';
import { Booking, HotelOffer, HotelSearchParams, HotelSort } from '../../core/api/models';
import { TravelApi } from '../../core/api/travel-api';
import { HOTEL_CITIES } from '../../core/catalog';
import { BookingHistory } from '../../core/state/booking-history';
import { hotelInitials } from '../../shared/initials';
import { addDays, parseIsoDate, toIsoDate, today } from '../../shared/dates';
import { errorMessage } from '../../shared/form-errors';
import { EmptyState, PageHeader, ProblemAlert, SearchSummary } from '../../shared/ui';
import { compactViewport } from '../../shared/viewport';
import { BookHotelDialog } from './book-hotel-dialog';

@Component({
  selector: 'app-hotel-search',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    MatButtonModule,
    MatButtonToggleModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatSelectModule,
    PageHeader,
    ProblemAlert,
    EmptyState,
    SearchSummary,
  ],
  templateUrl: './hotel-search.html',
  styleUrl: './hotel-search.scss',
})
export class HotelSearchPage implements OnInit {
  private readonly api = inject(TravelApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly history = inject(BookingHistory);
  private readonly destroyRef = inject(DestroyRef);
  private searchSubscription?: Subscription;

  protected readonly cities = HOTEL_CITIES;
  protected readonly minDate = today();
  protected readonly maxDate = addDays(today(), 365);
  protected readonly errorMessage = errorMessage;
  protected readonly starOptions = [1, 2, 3, 4, 5];

  protected readonly form = new FormGroup({
    city: new FormControl('Palma', { nonNullable: true, validators: [Validators.required] }),
    checkIn: new FormControl<Date | null>(addDays(today(), 14), [Validators.required]),
    checkOut: new FormControl<Date | null>(addDays(today(), 17), [Validators.required]),
    guests: new FormControl(2, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(20)],
    }),
    rooms: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(5)],
    }),
    minStars: new FormControl<number | null>(null),
    maxPricePerNight: new FormControl<number | null>(null, [Validators.min(1)]),
    sort: new FormControl<HotelSort>('PRICE', { nonNullable: true }),
  });

  /** On a phone the form folds into a summary once there are results. */
  protected readonly compact = compactViewport();
  protected readonly editing = signal(false);

  protected readonly loading = signal(false);
  protected readonly error = signal<ApiError | null>(null);
  protected readonly results = signal<HotelOffer[] | null>(null);
  protected readonly lastQuery = signal<HotelSearchParams | null>(null);

  protected readonly lowestPrice = computed(() => {
    const offers = this.results();
    return offers?.length ? Math.min(...offers.map((o) => o.pricePerNight)) : undefined;
  });

  ngOnInit(): void {
    this.form.controls.sort.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      if (this.results()) this.search();
    });

    const query = this.route.snapshot.queryParamMap;
    const checkIn = parseIsoDate(query.get('checkIn'));
    const checkOut = parseIsoDate(query.get('checkOut'));
    if (query.get('city') && checkIn && checkOut) {
      this.form.patchValue(
        {
          city: query.get('city')!,
          checkIn,
          checkOut,
          guests: Number(query.get('guests') ?? 2) || 2,
          rooms: Number(query.get('rooms') ?? 1) || 1,
          minStars: query.get('minStars') ? Number(query.get('minStars')) : null,
          maxPricePerNight: query.get('maxPricePerNight')
            ? Number(query.get('maxPricePerNight'))
            : null,
          sort: (query.get('sort') as HotelSort | null) ?? 'PRICE',
        },
        { emitEvent: false },
      );
      this.search();
    }
  }

  protected search(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.editing.set(false);
    const value = this.form.getRawValue();
    const params: HotelSearchParams = {
      city: value.city,
      checkIn: toIsoDate(value.checkIn!),
      checkOut: toIsoDate(value.checkOut!),
      guests: value.guests,
      rooms: value.rooms,
      minStars: value.minStars,
      maxPricePerNight: value.maxPricePerNight || null,
      sort: value.sort,
    };
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: params,
      replaceUrl: true,
    });

    this.searchSubscription?.unsubscribe();
    this.loading.set(true);
    this.error.set(null);
    this.lastQuery.set(params);
    this.searchSubscription = this.api.searchHotels(params).subscribe({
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

  protected book(offer: HotelOffer): void {
    const query = this.lastQuery()!;
    this.dialog
      .open(BookHotelDialog, {
        data: {
          offer,
          checkIn: query.checkIn,
          checkOut: query.checkOut,
          guests: query.guests ?? 2,
        },
        width: '600px',
        maxWidth: '95vw',
      })
      .afterClosed()
      .subscribe((booking?: Booking) => {
        if (!booking) return;
        this.history.remember(booking);
        this.snackBar.open(`Reserva confirmada: ${booking.reference}`, 'OK', { duration: 5000 });
        void this.router.navigate(['/bookings', booking.reference]);
      });
  }

  protected readonly initials = hotelInitials;

  protected cityLabel(value: string): string {
    return HOTEL_CITIES.find((c) => c.value === value)?.label ?? value;
  }

  protected stars(count: number): number[] {
    return Array.from({ length: count }, (_, i) => i);
  }

  protected ratingLabel(rating: number): string {
    if (rating >= 9) return 'Excepcional';
    if (rating >= 8.5) return 'Fabuloso';
    if (rating >= 8) return 'Muy bueno';
    if (rating >= 7) return 'Bueno';
    return 'Correcto';
  }
}
