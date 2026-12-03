import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Inicio · Travel Search',
    loadComponent: () => import('./features/home/home').then((m) => m.HomePage),
  },
  {
    path: 'flights',
    title: 'Vuelos · Travel Search',
    loadComponent: () => import('./features/flights/flight-search').then((m) => m.FlightSearchPage),
  },
  {
    path: 'hotels',
    title: 'Hoteles · Travel Search',
    loadComponent: () => import('./features/hotels/hotel-search').then((m) => m.HotelSearchPage),
  },
  {
    path: 'bookings',
    title: 'Reservas · Travel Search',
    loadComponent: () => import('./features/bookings/bookings').then((m) => m.BookingsPage),
  },
  {
    path: 'bookings/:reference',
    title: 'Reserva · Travel Search',
    loadComponent: () => import('./features/bookings/bookings').then((m) => m.BookingsPage),
  },
  {
    path: 'explorer',
    title: 'Explorador del API · Travel Search',
    loadComponent: () => import('./features/explorer/explorer').then((m) => m.ExplorerPage),
  },
  {
    path: 'activity',
    title: 'Actividad · Travel Search',
    loadComponent: () => import('./features/activity/activity').then((m) => m.ActivityPage),
  },
  { path: '**', redirectTo: '' },
];
