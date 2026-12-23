import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError } from 'rxjs';
import { LoadingService } from '../services/loading.service';
import { ApiErrorResponse } from '../models/models';

export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);
  loading.start();

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const apiError: ApiErrorResponse =
        err.error && typeof err.error === 'object' && 'message' in err.error
          ? (err.error as ApiErrorResponse)
          : {
              timestamp: new Date().toISOString(),
              status: err.status || 0,
              message: err.status === 0
                ? 'Cannot reach the backend server at http://localhost:8080. Please make sure Spring Boot is running.'
                : err.message || 'An unexpected request error occurred.'
            };
      return throwError(() => apiError);
    }),
    finalize(() => loading.stop())
  );
};
