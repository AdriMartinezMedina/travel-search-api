import { HttpErrorResponse } from '@angular/common/http';

/** Error body of the API: RFC 9457 problem details, plus one message per invalid field on 400. */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string>;
}

/** Any failed call to the API, already parsed, so components never deal with HttpErrorResponse. */
export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDetail | null;

  constructor(status: number, problem: ProblemDetail | null, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
  }

  /** Field → message, as sent by the API on 400. */
  get fieldErrors(): Record<string, string> {
    return this.problem?.errors ?? {};
  }

  /** A short heading for the user, by status code. */
  get heading(): string {
    if (this.status === 0) return 'Sin conexión con el API';
    if (this.status === 400) return 'Datos no válidos';
    if (this.status === 404) return 'No encontrado';
    if (this.status === 409) return 'No se puede completar la operación';
    if (this.status >= 500) return 'Error del servidor';
    return `Error ${this.status}`;
  }

  static from(error: unknown): ApiError {
    if (error instanceof ApiError) {
      return error;
    }
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return new ApiError(
          0,
          null,
          'No se ha podido contactar con el servidor. Comprueba que el API está arrancado.',
        );
      }
      const problem = isProblemDetail(error.error) ? error.error : null;
      const message = problem?.detail ?? problem?.title ?? error.statusText ?? error.message;
      return new ApiError(error.status, problem, message);
    }
    return new ApiError(0, null, error instanceof Error ? error.message : String(error));
  }
}

export function isProblemDetail(body: unknown): body is ProblemDetail {
  return (
    typeof body === 'object' &&
    body !== null &&
    ('title' in body || 'detail' in body) &&
    'status' in body
  );
}
