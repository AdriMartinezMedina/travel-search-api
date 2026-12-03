import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

import { environment } from '../../../environments/environment';
import { ApiHealth } from '../../core/state/api-health';
import { BookingHistory } from '../../core/state/booking-history';
import { ENDPOINTS } from '../explorer/endpoints';
import { MethodBadge } from '../../shared/ui';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatButtonModule, MatIconModule, MethodBadge],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class HomePage {
  protected readonly health = inject(ApiHealth);
  protected readonly history = inject(BookingHistory);
  protected readonly apiPublicUrl = environment.apiPublicUrl;
  protected readonly endpoints = ENDPOINTS.filter((e) => e.group !== 'Sistema');

  protected readonly actions = [
    {
      link: '/flights',
      icon: 'flight',
      title: 'Buscar vuelos',
      text: '~3.600 vuelos en 10 rutas para los próximos 60 días. Filtra por precio y ordena por precio, duración u hora.',
    },
    {
      link: '/hotels',
      icon: 'hotel',
      title: 'Buscar hoteles',
      text: 'Disponibilidad noche a noche en 13 hoteles de 7 ciudades, con filtros por estrellas y precio.',
    },
    {
      link: '/bookings',
      icon: 'confirmation_number',
      title: 'Gestionar reservas',
      text: 'Consulta una reserva por su localizador y cancélala para liberar plazas o habitaciones.',
    },
    {
      link: '/explorer',
      icon: 'terminal',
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
