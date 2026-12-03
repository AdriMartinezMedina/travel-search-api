import { BreakpointObserver } from '@angular/cdk/layout';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';

import { environment } from '../environments/environment';
import { ApiLogStore } from './core/http/api-log.store';
import { ApiHealth } from './core/state/api-health';
import { Theme } from './core/state/theme';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  exact?: boolean;
}

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    DatePipe,
    MatSidenavModule,
    MatToolbarModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    MatBadgeModule,
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  protected readonly health = inject(ApiHealth);
  protected readonly log = inject(ApiLogStore);
  protected readonly theme = inject(Theme);
  protected readonly apiPublicUrl = environment.apiPublicUrl;

  protected readonly isHandset = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 959.98px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  protected readonly product: NavItem[] = [
    { path: '/', label: 'Inicio', icon: 'space_dashboard', exact: true },
    { path: '/flights', label: 'Vuelos', icon: 'flight' },
    { path: '/hotels', label: 'Hoteles', icon: 'hotel' },
    { path: '/bookings', label: 'Reservas', icon: 'confirmation_number' },
  ];

  protected readonly developer: NavItem[] = [
    { path: '/explorer', label: 'Explorador del API', icon: 'terminal' },
    { path: '/activity', label: 'Actividad', icon: 'monitor_heart' },
  ];

  protected readonly healthLabel = computed(() => {
    switch (this.health.state()) {
      case 'up':
        return 'API operativo';
      case 'waking':
        return 'Arrancando el API…';
      case 'down':
        return 'API no disponible';
      default:
        return 'Comprobando…';
    }
  });

  ngOnInit(): void {
    this.health.check();
  }
}
