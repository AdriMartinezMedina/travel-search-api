import { BreakpointObserver } from '@angular/cdk/layout';
import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { version } from '../../package.json';
import { environment } from '../environments/environment';
import { ApiLogStore } from './core/http/api-log.store';
import { ApiHealth } from './core/state/api-health';
import { Theme } from './core/state/theme';

type Layout = 'phone' | 'tablet' | 'desktop';

const PHONE = '(max-width: 599.98px)';
const TABLET = '(max-width: 959.98px)';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  exact?: boolean;
  /** Shorter label for the tablet navigation rail. */
  short?: string;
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
    MatIconModule,
    MatMenuModule,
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
  protected readonly apiHost = environment.apiPublicUrl.replace(/^https?:\/\//, '');
  protected readonly version = version;

  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );

  /** phone < 600 px (app bar + tab bar), tablet < 960 px (navigation rail), desktop (sidebar). */
  protected readonly layout = toSignal(
    inject(BreakpointObserver)
      .observe([PHONE, TABLET])
      .pipe(
        map((state): Layout =>
          state.breakpoints[PHONE] ? 'phone' : state.breakpoints[TABLET] ? 'tablet' : 'desktop',
        ),
      ),
    { initialValue: 'desktop' as Layout },
  );

  protected readonly product: NavItem[] = [
    { path: '/', label: 'Inicio', icon: 'home', exact: true },
    { path: '/flights', label: 'Vuelos', icon: 'flight' },
    { path: '/hotels', label: 'Hoteles', icon: 'hotel' },
    { path: '/bookings', label: 'Reservas', icon: 'confirmation_number' },
  ];

  protected readonly developer: NavItem[] = [
    { path: '/explorer', label: 'Explorador del API', icon: 'terminal', short: 'Explorador' },
    { path: '/activity', label: 'Actividad', icon: 'monitor_heart' },
  ];

  /** Breadcrumb of the top bar: menu group and page. */
  protected readonly section = computed(() => {
    const path = this.url().split(/[?#]/)[0];
    const developer = this.developer.find((item) => path.startsWith(item.path));
    if (developer) return { group: 'Desarrolladores', label: developer.label };
    const product = this.product.find((item) => item.path !== '/' && path.startsWith(item.path));
    return { group: 'Consola web', label: product?.label ?? 'Inicio' };
  });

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

  /** One-word API status for the mobile top bar. */
  protected readonly healthShort = computed(() => {
    switch (this.health.state()) {
      case 'up':
        return 'Operativo';
      case 'waking':
        return 'Arrancando';
      case 'down':
        return 'Caído';
      default:
        return 'Comprobando';
    }
  });

  ngOnInit(): void {
    this.health.check();
  }
}
