import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth-service';

const SKIP_ENDPOINTS = ['/api/auth/login', '/api/auth/register', '/api/auth/refresh'];

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    if (SKIP_ENDPOINTS.some(u => req.url.includes(u))) return next(req);

    const authService = inject(AuthService);
    const withToken = (token: string | null) =>
        token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

    return next(withToken(authService.getToken())).pipe(
        catchError((err: HttpErrorResponse) => {
            if (err.status !== 401) return throwError(() => err);
            return authService.refreshToken().pipe(
                switchMap(res => next(withToken(res.accessToken))),
                catchError(refreshErr => {
                    authService.clearSession();
                    return throwError(() => refreshErr);
                })
            );
        })
    );
};
