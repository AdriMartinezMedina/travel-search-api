import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { SKIP_API_LOG } from '../http/api-log.interceptor';
import { ApiError } from './api-error';
import {
  Booking,
  FlightBookingRequest,
  FlightOffer,
  FlightSearchParams,
  Health,
  Hotel,
  HotelBookingRequest,
  HotelOffer,
  HotelSearchParams,
} from './models';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiBaseUrl,
});

/** Typed client for every endpoint of Travel Search API. Errors are always {@link ApiError}. */
@Injectable({ providedIn: 'root' })
export class TravelApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  searchFlights(params: FlightSearchParams): Observable<FlightOffer[]> {
    return this.get<FlightOffer[]>('/api/flights/search', toHttpParams({ ...params }));
  }

  getFlight(id: number): Observable<FlightOffer> {
    return this.get<FlightOffer>(`/api/flights/${id}`);
  }

  searchHotels(params: HotelSearchParams): Observable<HotelOffer[]> {
    return this.get<HotelOffer[]>('/api/hotels/search', toHttpParams({ ...params }));
  }

  getHotel(id: number): Observable<Hotel> {
    return this.get<Hotel>(`/api/hotels/${id}`);
  }

  bookFlight(request: FlightBookingRequest): Observable<Booking> {
    return this.http
      .post<Booking>(this.url('/api/bookings/flights'), request)
      .pipe(catchError(toApiError));
  }

  bookHotel(request: HotelBookingRequest): Observable<Booking> {
    return this.http
      .post<Booking>(this.url('/api/bookings/hotels'), request)
      .pipe(catchError(toApiError));
  }

  getBooking(reference: string): Observable<Booking> {
    return this.get<Booking>(`/api/bookings/${encodeURIComponent(reference)}`);
  }

  cancelBooking(reference: string): Observable<Booking> {
    return this.http
      .delete<Booking>(this.url(`/api/bookings/${encodeURIComponent(reference)}`))
      .pipe(catchError(toApiError));
  }

  /** Spring Boot Actuator health. Not added to the activity log, since it is polled. */
  health(): Observable<Health> {
    return this.http
      .get<Health>(this.url('/actuator/health'), {
        context: new HttpContext().set(SKIP_API_LOG, true),
      })
      .pipe(catchError(toApiError));
  }

  url(path: string): string {
    return `${this.baseUrl}${path}`;
  }

  private get<T>(path: string, params?: HttpParams): Observable<T> {
    return this.http.get<T>(this.url(path), { params }).pipe(catchError(toApiError));
  }
}

function toApiError(error: unknown): Observable<never> {
  return throwError(() => ApiError.from(error));
}

/** Query parameters without the empty ones, so the API applies its defaults. */
export function toHttpParams(values: Record<string, unknown>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== null && value !== undefined && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}
