import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { map, startWith } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiHealth } from '../../core/state/api-health';
import { AIRPORTS, destinationsFrom, ROUTES } from '../../core/catalog';
import { BookingHistory } from '../../core/state/booking-history';
import { addDays, toIsoDate, today } from '../../shared/dates';
import { ENDPOINTS } from '../explorer/endpoints';
import { MethodBadge } from '../../shared/ui';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    ReactiveFormsModule,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatSelectModule,
    MethodBadge,
  ],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class HomePage {
  protected readonly health = inject(ApiHealth);
  protected readonly history = inject(BookingHistory);
  protected readonly apiPublicUrl = environment.apiPublicUrl;
  protected readonly endpoints = ENDPOINTS.filter((e) => e.group !== 'Sistema');
  private readonly router = inject(Router);

  /** Airports of the route map, placed roughly on a map of western Europe. */
  protected readonly airports = AIRPORTS.map((a) => {
    const [x, y, labelX, labelY] = MAP_POSITIONS[a.code];
    return { code: a.code, x, y, labelX, labelY };
  });

  /** Each route as a gentle arc between its two airports. */
  protected readonly routes = ROUTES.map(([from, to]) => {
    const [x1, y1] = MAP_POSITIONS[from];
    const [x2, y2] = MAP_POSITIONS[to];
    const length = Math.hypot(x2 - x1, y2 - y1);
    let nx = -(y2 - y1) / length;
    let ny = (x2 - x1) / length;
    if (ny > 0) [nx, ny] = [-nx, -ny];
    const cx = Math.round((x1 + x2) / 2 + nx * length * 0.18);
    const cy = Math.round((y1 + y2) / 2 + ny * length * 0.18);
    return { d: `M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`, hub: from === 'PMI' || to === 'PMI' };
  });

  protected readonly catalog = AIRPORTS;
  protected readonly minDate = today();
  protected readonly quick = new FormGroup({
    origin: new FormControl('PMI', { nonNullable: true, validators: [Validators.required] }),
    destination: new FormControl('BCN', { nonNullable: true, validators: [Validators.required] }),
    date: new FormControl<Date | null>(addDays(today(), 7), [Validators.required]),
    passengers: new FormControl(1, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1), Validators.max(9)],
    }),
  });

  protected readonly destinations = toSignal(
    this.quick.controls.origin.valueChanges.pipe(
      startWith(this.quick.controls.origin.value),
      map((origin) => {
        const options = destinationsFrom(origin);
        const destination = this.quick.controls.destination;
        if (!options.some((a) => a.code === destination.value)) {
          destination.setValue(options[0]?.code ?? '');
        }
        return options;
      }),
    ),
    { requireSync: true },
  );

  protected searchFlights(): void {
    const { origin, destination, date, passengers } = this.quick.getRawValue();
    if (this.quick.invalid || !date) return;
    void this.router.navigate(['/flights'], {
      queryParams: { origin, destination, date: toIsoDate(date), passengers },
    });
  }

  protected readonly actions = [
    {
      link: '/flights',
      icon: 'flight',
      tone: 'blue',
      title: 'Buscar vuelos',
      text: '~3.600 vuelos en 10 rutas para los próximos 60 días. Filtra por precio y ordena por precio, duración u hora.',
    },
    {
      link: '/hotels',
      icon: 'hotel',
      tone: 'rust',
      title: 'Buscar hoteles',
      text: 'Disponibilidad noche a noche en 13 hoteles de 7 ciudades, con filtros por estrellas y precio.',
    },
    {
      link: '/bookings',
      icon: 'confirmation_number',
      tone: 'green',
      title: 'Gestionar reservas',
      text: 'Consulta una reserva por su localizador y cancélala para liberar plazas o habitaciones.',
    },
    {
      link: '/explorer',
      icon: 'terminal',
      tone: 'ink',
      title: 'Explorador del API',
      text: 'Lanza peticiones a mano, prueba escenarios de error y copia el comando cURL equivalente.',
    },
  ];

  protected readonly rules = [
    {
      icon: 'event_available',
      title: 'Disponibilidad por noches',
      text: 'Manda la noche más ocupada de la estancia: dos reservas en noches distintas no se suman.',
    },
    {
      icon: 'lock',
      title: 'Sin overbooking',
      text: 'Bloqueo optimista en vuelos (@Version) y pesimista en hoteles para peticiones simultáneas.',
    },
    {
      icon: 'rule',
      title: 'Errores RFC 9457',
      text: 'Problem details uniformes: 400 con un mensaje por campo, 404 y 409 por reglas de negocio.',
    },
    {
      icon: 'qr_code_2',
      title: 'Localizadores seguros',
      text: 'Generados con SecureRandom y sin caracteres confusos, como TS-7K3QXM.',
    },
  ];
}

/** [x, y, label x, label y] of each airport in the 470×370 map. */
const MAP_POSITIONS: Record<string, readonly [number, number, number, number]> = {
  LHR: [260, 41, 270, 45],
  CDG: [395, 90, 405, 94],
  BCN: [374, 244, 332, 238],
  MAD: [119, 261, 88, 250],
  VLC: [258, 280, 240, 303],
  AGP: [78, 337, 90, 341],
  PMI: [403, 279, 398, 308],
};
