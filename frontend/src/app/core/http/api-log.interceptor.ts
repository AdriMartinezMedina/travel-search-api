import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize, tap } from 'rxjs';

import { ApiLogStore } from './api-log.store';

/** Set on a request to keep it out of the activity log (health polling). */
export const SKIP_API_LOG = new HttpContextToken<boolean>(() => false);

/** Records every call to the API (method, URL, status, time and bodies) for the Activity page. */
export const apiLogInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SKIP_API_LOG)) {
    return next(req);
  }
  const log = inject(ApiLogStore);
  const startedAt = performance.now();
  const id = log.start(req.method, req.urlWithParams, req.body);
  let finished = false;

  return next(req).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) {
          finished = true;
          log.finish(id, event.status, event.body, performance.now() - startedAt);
        }
      },
      error: (error: unknown) => {
        finished = true;
        const status = error instanceof HttpErrorResponse ? error.status : 0;
        const body = error instanceof HttpErrorResponse ? error.error : String(error);
        log.finish(id, status, body, performance.now() - startedAt);
      },
    }),
    finalize(() => {
      if (!finished) {
        log.cancel(id, performance.now() - startedAt);
      }
    }),
  );
};
