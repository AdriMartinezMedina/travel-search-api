import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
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
import { Booking, Hotel, HotelOffer } from '../../core/api/models';
import { TravelApi } from '../../core/api/travel-api';
import { applyServerErrors, errorMessage } from '../../shared/form-errors';
import { ProblemAlert } from '../../shared/ui';

export interface BookHotelData {
  offer: HotelOffer;
  checkIn: string;
  checkOut: string;
  guests: number;
}

/** Books hotel rooms. Loads the hotel (GET /api/hotels/{id}) to show its capacity. */
@Component({
  selector: 'app-book-hotel-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ProblemAlert,
  ],
  template: `
    <h2 mat-dialog-title>Reservar en {{ data.offer.name }}</h2>
    <form [formGroup]="form" (ngSubmit)="submit()">
      <mat-dialog-content>
        <div class="dialog-summary">
          <div class="row">
            <strong
              >{{ data.checkIn | date: 'EEE d MMM' }} →
              {{ data.checkOut | date: 'EEE d MMM y' }}</strong
            >
            <span class="muted"
              >{{ data.offer.nights }} {{ data.offer.nights === 1 ? 'noche' : 'noches' }}</span
            >
          </div>
          <div class="row muted">
            <span
              >{{ data.offer.stars }}★ · nota {{ data.offer.rating | number: '1.1-1' }} ·
              {{ data.offer.city }}</span
            >
            <span>{{ data.offer.pricePerNight | currency }} / noche</span>
          </div>
          <div class="row facts">
            @if (hotel(); as h) {
              <span
                ><mat-icon>group</mat-icon> Hasta {{ h.maxGuestsPerRoom }} huéspedes por
                habitación</span
              >
              <span
                ><mat-icon>meeting_room</mat-icon> {{ data.offer.roomsLeft }} de
                {{ h.totalRooms }} libres</span
              >
            } @else {
              <mat-spinner diameter="16" /> <span class="muted">Cargando ficha del hotel…</span>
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
            <mat-label>Habitaciones</mat-label>
            <input matInput type="number" min="1" max="5" formControlName="rooms" />
            @if (form.controls.rooms.invalid) {
              <mat-error>{{ errorMessage(form.controls.rooms) }}</mat-error>
            }
          </mat-form-field>
          <mat-form-field>
            <mat-label>Huéspedes</mat-label>
            <input matInput type="number" min="1" max="20" formControlName="guests" />
            @if (form.controls.guests.invalid) {
              <mat-error>{{ errorMessage(form.controls.guests) }}</mat-error>
            } @else if (capacityWarning()) {
              <mat-hint class="warn">{{ capacityWarning() }}</mat-hint>
            }
          </mat-form-field>
        </div>
        <div class="total">
          <span class="muted"
            >{{ data.offer.nights }} noches × {{ rooms() || 0 }} hab. ×
            {{ data.offer.pricePerNight | currency }}</span
          >
          <strong>{{ total() | currency }}</strong>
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
    .facts {
      justify-content: flex-start;
      gap: 16px;
      font-size: 0.85rem;
    }
    .facts span {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .facts mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
      color: var(--mat-sys-primary);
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
    .warn {
      color: var(--app-warning);
    }
    .total {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-top: 8px;
      flex-wrap: wrap;
      gap: 8px;
    }
    .total strong {
      font-size: 1.4rem;
    }
  `,
})
export class BookHotelDialog implements OnInit {
  private readonly api = inject(TravelApi);
  private readonly dialogRef = inject<MatDialogRef<BookHotelDialog, Booking>>(MatDialogRef);
  protected readonly data = inject<BookHotelData>(MAT_DIALOG_DATA);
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
    rooms: new FormControl(this.data.offer.rooms, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(5)],
    }),
    guests: new FormControl(this.data.guests, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(20)],
    }),
  });

  protected readonly hotel = signal<Hotel | null>(null);
  protected readonly submitting = signal(false);
  protected readonly error = signal<ApiError | null>(null);

  protected readonly rooms = toSignal(this.form.controls.rooms.valueChanges, {
    initialValue: this.form.controls.rooms.value,
  });
  private readonly guests = toSignal(this.form.controls.guests.valueChanges, {
    initialValue: this.form.controls.guests.value,
  });
  protected readonly total = computed(
    () => this.data.offer.pricePerNight * this.data.offer.nights * (this.rooms() || 0),
  );
  protected readonly capacityWarning = computed(() => {
    const hotel = this.hotel();
    if (!hotel) return '';
    const capacity = hotel.maxGuestsPerRoom * (this.rooms() || 0);
    return this.guests() > capacity ? `Caben ${capacity} huéspedes en ${this.rooms()} hab.` : '';
  });

  ngOnInit(): void {
    this.api.getHotel(this.data.offer.id).subscribe({
      next: (hotel) => this.hotel.set(hotel),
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
    this.api
      .bookHotel({
        hotelId: this.data.offer.id,
        checkIn: this.data.checkIn,
        checkOut: this.data.checkOut,
        ...this.form.getRawValue(),
      })
      .subscribe({
        next: (booking) => this.dialogRef.close(booking),
        error: (error: ApiError) => {
          this.submitting.set(false);
          applyServerErrors(this.form, error);
          this.error.set(error);
        },
      });
  }
}
