import { AbstractControl, FormGroup } from '@angular/forms';

import { ApiError } from '../core/api/api-error';

/**
 * Puts the field errors of a 400 response on the matching form controls (`server` error key),
 * so they show under each field. Returns the messages that did not match any control.
 */
export function applyServerErrors(form: FormGroup, error: ApiError): string[] {
  const unmatched: string[] = [];
  for (const [field, message] of Object.entries(error.fieldErrors)) {
    const control = form.get(field);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), server: message });
      control.markAsTouched();
    } else {
      unmatched.push(message);
    }
  }
  return unmatched;
}

/** Message for the first error of a control, in Spanish. */
export function errorMessage(control: AbstractControl | null): string {
  const errors = control?.errors;
  if (!errors) return '';
  if (errors['required']) return 'Obligatorio';
  if (errors['email']) return 'Email no válido';
  if (errors['min']) return `Mínimo ${errors['min'].min}`;
  if (errors['max']) return `Máximo ${errors['max'].max}`;
  if (errors['maxlength']) return `Máximo ${errors['maxlength'].requiredLength} caracteres`;
  if (errors['pattern']) return 'Formato no válido';
  if (errors['matDatepickerParse']) return 'Fecha no válida';
  if (errors['matDatepickerMin']) return 'Fecha pasada';
  if (errors['matDatepickerMax']) return 'Fecha demasiado lejana';
  if (errors['matStartDateInvalid'] || errors['matEndDateInvalid']) return 'Rango no válido';
  if (errors['server']) return `API: ${errors['server']}`;
  const first = Object.values(errors)[0];
  return typeof first === 'string' ? first : 'Valor no válido';
}
