import { Clipboard } from '@angular/cdk/clipboard';
import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';

import { ApiError } from '../../core/api/api-error';
import { TravelApi } from '../../core/api/travel-api';
import { BookingHistory } from '../../core/state/booking-history';
import { hotelInitials } from '../../shared/initials';
import {
  DurationPipe,
  EmptyState,
  JsonHighlightPipe,
  PageHeader,
  ProblemAlert,
} from '../../shared/ui';
import { ConfirmDialog, ConfirmDialogData } from './confirm-dialog';

@Component({
  selector: 'app-bookings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    CurrencyPipe,
    DatePipe,
    MatButtonModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressBarModule,
    MatTooltipModule,
    PageHeader,
    ProblemAlert,
    EmptyState,
    DurationPipe,
    JsonHighlightPipe,
  ],
  templateUrl: './bookings.html',
  styleUrl: './bookings.scss',
})
export class BookingsPage {
  private readonly api = inject(TravelApi);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly clipboard = inject(Clipboard);
  protected readonly history = inject(BookingHistory);
  protected readonly initials = hotelInitials;

  /** From the route /bookings/:reference. */
  readonly reference = input<string>();

  protected readonly lookup = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/^\s*[A-Za-z0-9-]{3,20}\s*$/)],
  });
  protected readonly lookupForm = new FormGroup({ reference: this.lookup });

  protected readonly booking = rxResource({
    params: () => this.reference()?.toUpperCase() || undefined,
    stream: ({ params }) => this.api.getBooking(params),
  });

  protected readonly loadError = computed(() => {
    const error = this.booking.error();
    return error ? ApiError.from(error) : null;
  });

  protected readonly cancelling = signal(false);
  protected readonly cancelError = signal<ApiError | null>(null);

  protected readonly flightDuration = computed(() => {
    // value() throws while the resource is in error state
    const flight = this.booking.hasValue() ? this.booking.value().flight : undefined;
    if (!flight) return null;
    return (
      (new Date(flight.arrivalTime).getTime() - new Date(flight.departureTime).getTime()) / 60_000
    );
  });

  constructor() {
    effect(() => {
      const reference = this.reference();
      this.lookup.setValue(reference?.toUpperCase() ?? '');
      this.cancelError.set(null);
    });
    // Every booking we see is kept in the local history, so its reference is not lost
    effect(() => {
      if (this.booking.hasValue()) this.history.remember(this.booking.value());
    });
  }

  protected search(): void {
    if (this.lookup.invalid) {
      this.lookup.markAsTouched();
      return;
    }
    const reference = this.lookup.value.trim().toUpperCase();
    if (reference === this.reference()?.toUpperCase()) {
      this.booking.reload();
    } else {
      void this.router.navigate(['/bookings', reference]);
    }
  }

  protected copy(reference: string): void {
    this.clipboard.copy(reference);
    this.snackBar.open('Localizador copiado', undefined, { duration: 2000 });
  }

  protected cancel(): void {
    if (!this.booking.hasValue()) return;
    const booking = this.booking.value();
    const data: ConfirmDialogData = {
      title: `¿Cancelar la reserva ${booking.reference}?`,
      message:
        booking.type === 'FLIGHT'
          ? 'Se liberarán las plazas del vuelo. La reserva se conserva con estado CANCELADA.'
          : 'Se liberarán las habitaciones para esas noches. La reserva se conserva con estado CANCELADA.',
      confirm: 'Cancelar reserva',
      endpoint: `DELETE /api/bookings/${booking.reference}`,
    };
    this.dialog
      .open(ConfirmDialog, { data, width: '440px' })
      .afterClosed()
      .subscribe((confirmed?: boolean) => {
        if (!confirmed) return;
        this.cancelling.set(true);
        this.cancelError.set(null);
        this.api.cancelBooking(booking.reference).subscribe({
          next: (cancelled) => {
            this.cancelling.set(false);
            this.booking.set(cancelled);
            this.history.update(cancelled);
            this.snackBar.open('Reserva cancelada', 'OK', { duration: 4000 });
          },
          error: (error: ApiError) => {
            this.cancelling.set(false);
            this.cancelError.set(error);
          },
        });
      });
  }
}
