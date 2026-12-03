import { CurrencyPipe, DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ApiError } from '../../core/api/api-error';
import { Booking, FlightOffer } from '../../core/api/models';
import { TravelApi } from '../../core/api/travel-api';
import { applyServerErrors, errorMessage } from '../../shared/form-errors';
import { DurationPipe, ProblemAlert } from '../../shared/ui';

export interface BookFlightData {
  offer: FlightOffer;
}

/** Books seats on a flight. Checks the current availability first (GET /api/flights/{id}). */
@Component({
  selector: 'app-book-flight-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ProblemAlert,
    DurationPipe,
  ],
  template: `
    <h2 mat-dialog-title>Reservar vuelo {{ offer.flightNumber }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content>
        <div class="dialog-summary">
          <div class="row">
            <strong>{{ offer.origin }} → {{ offer.destination }}</strong>
            <span class="muted">{{ offer.airline }}</span>
          </div>
          <div class="row muted">
            <span>
              {{ offer.departureTime | date: 'EEE d MMM, HH:mm' }} –
              {{ offer.arrivalTime | date: 'HH:mm' }} ({{ offer.durationMinutes | duration }})
            </span>
          </div>
          <div class="row availability">
            @if (seatsLeft() === null) {
              <mat-spinner diameter="16" /> <span class="muted">Comprobando disponibilidad…</span>
            } @else {
              <mat-icon>check_circle</mat-icon>
              <span>{{ seatsLeft() }} plazas libres ahora mismo</span>
            }
          </div>
        </div>

        @if (error(); as err) {
          <app-problem-alert [error]="err" />
        }

        <div class="fields">
          <mat-form-field class="full">
            <mat-label>Nombre del titular</mat-label>
            <input matInput formControlName="holderName" autocomplete="name" maxlength="100" />
            @if (form.controls.holderName.invalid) {
              <mat-error>{{ errorMessage(form.controls.holderName) }}</mat-error>
            }
          </mat-form-field>
          <mat-form-field class="full">
            <mat-label>Email</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="email" />
            @if (form.controls.email.invalid) {
              <mat-error>{{ errorMessage(form.controls.email) }}</mat-error>
            }
          </mat-form-field>
          <mat-form-field>
            <mat-label>Plazas</mat-label>
            <input matInput type="number" min="1" max="9" formControlName="seats" />
            @if (form.controls.seats.invalid) {
              <mat-error>{{ errorMessage(form.controls.seats) }}</mat-error>
            }
          </mat-form-field>
          <div class="total">
            <span class="muted">Total</span>
            <strong>{{ total() | currency }}</strong>
          </div>
        </div>
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit" [disabled]="submitting()">
          @if (submitting()) {
            <mat-spinner diameter="18" />
          } @else {
            Confirmar reserva
          }
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .row {
      display: flex;
      gap: 8px;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
    }
    .row + .row {
      margin-top: 4px;
    }
    .availability {
      justify-content: flex-start;
      font-size: 0.85rem;
    }
    .availability mat-icon {
      color: var(--app-success);
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    app-problem-alert {
      display: block;
      margin-bottom: 16px;
    }
    .fields {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4px 16px;
    }
    .full {
      grid-column: 1 / -1;
    }
    .total {
      display: grid;
      justify-items: end;
      align-content: center;
    }
    .total strong {
      font-size: 1.4rem;
    }
  `,
})
export class BookFlightDialog implements OnInit {
  private readonly api = inject(TravelApi);
  private readonly dialogRef = inject<MatDialogRef<BookFlightDialog, Booking>>(MatDialogRef);
  protected readonly offer = inject<BookFlightData>(MAT_DIALOG_DATA).offer;
  protected readonly errorMessage = errorMessage;

  protected readonly form = new FormGroup({
    holderName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    seats: new FormControl(this.offer.passengers, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(9)],
    }),
  });

  protected readonly seatsLeft = signal<number | null>(null);
  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);

  private readonly seats = toSignal(this.form.controls.seats.valueChanges, {
    initialValue: this.form.controls.seats.value,
  });
  protected readonly total = computed(() => this.offer.pricePerPassenger * (this.seats() || 0));

  ngOnInit(): void {
    this.api.getFlight(this.offer.id).subscribe({
      next: (flight) => this.seatsLeft.set(flight.seatsLeft),
      error: (error: ApiError) => this.error.set(error),
    });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    this.api.bookFlight({ flightId: this.offer.id, ...this.form.getRawValue() }).subscribe({
      next: (booking) => this.dialogRef.close(booking),
      error: (error: ApiError) => {
        this.submitting.set(false);
        applyServerErrors(this.form, error);
        this.error.set(error);
      },
    });
  }
}
