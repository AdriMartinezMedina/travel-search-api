import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { apiLogInterceptor } from '../http/api-log.interceptor';
import { ApiLogStore } from '../http/api-log.store';
import { ApiError } from './api-error';
import { TravelApi } from './travel-api';

describe('TravelApi', () => {
  let api: TravelApi;
  let http: HttpTestingController;
  let log: ApiLogStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiLogInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    api = TestBed.inject(TravelApi);
    http = TestBed.inject(HttpTestingController);
    log = TestBed.inject(ApiLogStore);
  });

  afterEach(() => http.verify());

  it('sends only the search parameters that have a value', () => {
    api
      .searchFlights({
        origin: 'PMI',
        destination: 'MAD',
        date: '2030-01-15',
        passengers: 2,
        maxPrice: null,
      })
      .subscribe();

    const req = http.expectOne((r) => r.url === '/api/flights/search');
    expect(req.request.params.keys().sort()).toEqual([
      'date',
      'destination',
      'origin',
      'passengers',
    ]);
    expect(req.request.params.get('passengers')).toBe('2');
    req.flush([]);
  });

  it('encodes the booking reference in the path', () => {
    api.getBooking('TS-ABC/1').subscribe();
    http.expectOne('/api/bookings/TS-ABC%2F1').flush({});
  });

  it('turns a problem details response into an ApiError with the field errors', () => {
    let error: ApiError | undefined;
    api
      .bookFlight({ flightId: 1, holderName: '', email: 'x', seats: 0 })
      .subscribe({ error: (e) => (error = e) });

    http.expectOne('/api/bookings/flights').flush(
      {
        status: 400,
        title: 'Invalid request',
        detail: 'One or more fields are invalid.',
        errors: {
          email: 'must be a well-formed email address',
          seats: 'must be greater than or equal to 1',
        },
      },
      { status: 400, statusText: 'Bad Request' },
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error!.status).toBe(400);
    expect(error!.heading).toBe('Datos no válidos');
    expect(error!.message).toBe('One or more fields are invalid.');
    expect(Object.keys(error!.fieldErrors)).toEqual(['email', 'seats']);
  });

  it('reports a network failure as status 0', () => {
    let error: ApiError | undefined;
    api.getFlight(1).subscribe({ error: (e) => (error = e) });
    http.expectOne('/api/flights/1').error(new ProgressEvent('error'));

    expect(error!.status).toBe(0);
    expect(error!.heading).toBe('Sin conexión con el API');
  });

  it('logs API calls with status and body, but not health checks', () => {
    api.cancelBooking('TS-7K3QXM').subscribe({ error: () => undefined });
    http
      .expectOne('/api/bookings/TS-7K3QXM')
      .flush(
        { status: 409, title: 'Business rule violated', detail: 'Already cancelled' },
        { status: 409, statusText: 'Conflict' },
      );

    api.health().subscribe();
    http.expectOne('/actuator/health').flush({ status: 'UP' });

    expect(log.count()).toBe(1);
    const [entry] = log.entries();
    expect(entry.method).toBe('DELETE');
    expect(entry.status).toBe(409);
    expect(entry.state).toBe('done');
    expect(log.errorCount()).toBe(1);
  });
});
