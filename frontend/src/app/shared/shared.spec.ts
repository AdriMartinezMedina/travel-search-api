import { FormControl, FormGroup } from '@angular/forms';

import { ApiError } from '../core/api/api-error';
import { destinationsFrom } from '../core/catalog';
import { addDays, formatDuration, parseIsoDate, toIsoDate } from './dates';
import { applyServerErrors, errorMessage } from './form-errors';
import { hotelInitials } from './initials';
import { JsonHighlightPipe } from './ui';

describe('dates', () => {
  it('formats local dates without shifting the day', () => {
    expect(toIsoDate(new Date(2030, 0, 5, 23, 30))).toBe('2030-01-05');
    expect(toIsoDate(addDays(new Date(2030, 0, 31), 1))).toBe('2030-02-01');
  });

  it('parses only valid yyyy-MM-dd dates', () => {
    expect(parseIsoDate('2030-02-28')?.getDate()).toBe(28);
    expect(parseIsoDate('2030-02-30')).toBeNull();
    expect(parseIsoDate('15/01/2030')).toBeNull();
    expect(parseIsoDate(null)).toBeNull();
  });

  it('formats durations', () => {
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(145)).toBe('2 h 25 min');
  });
});

describe('catalog', () => {
  it('offers routes in both directions', () => {
    expect(destinationsFrom('CDG').map((a) => a.code)).toEqual(['PMI', 'BCN']);
    expect(destinationsFrom('PMI')).toHaveLength(6);
  });
});

describe('applyServerErrors', () => {
  it('puts each API field error on its control and returns the rest', () => {
    const form = new FormGroup({ email: new FormControl('x'), seats: new FormControl(0) });
    const error = new ApiError(
      400,
      {
        status: 400,
        title: 'Invalid request',
        errors: { email: 'bad email', flightBookingRequest: 'global' },
      },
      'x',
    );

    const unmatched = applyServerErrors(form, error);

    expect(errorMessage(form.controls.email)).toBe('API: bad email');
    expect(form.controls.email.touched).toBe(true);
    expect(form.controls.seats.errors).toBeNull();
    expect(unmatched).toEqual(['global']);
  });
});

describe('JsonHighlightPipe', () => {
  const pipe = new JsonHighlightPipe();

  it('escapes HTML before colouring', () => {
    const html = pipe.transform({ name: '<script>' });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('<span class="j-key">"name"</span>');
  });

  it('pretty-prints JSON text and shows an empty body', () => {
    expect(pipe.transform('{"a":1}')).toContain('<span class="j-num">1</span>');
    expect(pipe.transform('')).toContain('sin cuerpo');
  });
});

describe('hotelInitials', () => {
  it('skips words like Hotel or Hostal and takes two initials', () => {
    expect(hotelInitials('Casa Llevant Boutique')).toBe('CL');
    expect(hotelInitials('Mar i Cel Suites')).toBe('MC');
    expect(hotelInitials('Hotel Port Blau')).toBe('PB');
    expect(hotelInitials('Hotel')).toBe('H');
  });
});
