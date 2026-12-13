import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { catchError, EMPTY, finalize, forkJoin, map, Observable, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { User } from '../models/user';
import { AuthResponse } from '../models/auth-response';
import { AccountService } from './account-service';
import { Router } from '@angular/router';
import { TransactionService } from './transaction-service';
import { CardService } from './card-service';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
    private readonly API_ENDPOINT = `${environment.API_URL}/api/auth`;
    private readonly http = inject(HttpClient);
    private readonly accountService = inject(AccountService);
    private readonly transactionService = inject(TransactionService);
    private readonly cardService = inject(CardService);
    private readonly router = inject(Router);

    private tokenRefresh$: Observable<AuthResponse> | null = null;
    private accessToken: string | null = null;
    private readonly currentUser = signal<User | null>(null);
    readonly user = this.currentUser.asReadonly();
    readonly isAuthenticated = computed(() => this.currentUser() !== null);
    readonly isPrivileged = computed(() => this.currentUser()?.roles.some(r => ['ROLE_ADMIN', 'ROLE_MOD'].includes(r)));

    login(username: string, password: string) {
        return this.http.post<AuthResponse>(`${this.API_ENDPOINT}/login`, { username, password }, { withCredentials: true }).pipe(
            map(res => ({
                    token: res.accessToken,
                    user: this.mapUser(res.user)
                })
            ),
            tap(res => {
                this.accessToken = res.token;
                this.currentUser.set(res.user);
            }),
            switchMap(() => this.loadUserData()),
            catchError((err: HttpErrorResponse) => {
                const status = err.error?.errorCode;
                let message = 'An unexpected error occured';
                if (status === 'INVALID_CREDENTIALS') message = 'Invalid credentials';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    logout() {
        return this.http.post(`${this.API_ENDPOINT}/logout`, null, { withCredentials: true }).pipe(
            tap(() => {
                this.accessToken = null;
                this.currentUser.set(null);
                this.accountService.clearAccounts();
                this.transactionService.clearTransactions();
                this.cardService.clearCards();
                this.router.navigate(['/login']);
            })
        );
    }

    refreshToken() {
        this.tokenRefresh$ ??= this.http.post<AuthResponse>(`${this.API_ENDPOINT}/refresh`, null, { withCredentials: true }).pipe(
            tap(res => this.accessToken = res.accessToken),
            finalize(() => this.tokenRefresh$ = null),
            shareReplay({ bufferSize: 1, refCount: false })
        );
        return this.tokenRefresh$;
    }

    clearSession() {
        this.accessToken = null;
        this.currentUser.set(null);
        this.accountService.clearAccounts();
        this.transactionService.clearTransactions();
        this.cardService.clearCards();
    }

    getToken() {
        return this.accessToken;
    }

    autoLogin() {
        return this.refreshToken().pipe(
            map(res => this.mapUser(res.user)),
            tap(user => {
                this.currentUser.set(user);
                console.debug('Auto-logged in as', user.username);
            }),
            switchMap(() => this.loadUserData()),
            catchError((err: HttpErrorResponse) => {
                if (err.error?.errorCode === 'INVALID_REFRESH_TOKEN') {
                    console.debug('No active session');
                } else console.error('Auto-login failed:', err.status, err.error?.errorCode);
                this.clearSession();
                return EMPTY;
            })
        );
    }

    register(pin: string, username: string, password: string, firstName: string, lastName: string, email: string) {
        return this.http.post<AuthResponse>(`${this.API_ENDPOINT}/register`, { pin, username, password, firstName, lastName, email }, { withCredentials: true }).pipe(
            map(res => {
                if (!res.accessToken || !res.user) throw new Error('INVALID_RESPONSE');
                return {
                    token: res.accessToken,
                    user: this.mapUser(res.user)
                };
            }),
            tap(res => {
                this.accessToken = res.token;
                this.currentUser.set(res.user);
            }), catchError((err: HttpErrorResponse) => {
                const status = err.error?.errorCode;
                let message = 'An unexpected error occured';
                if (status === 'APPUSER_EXISTS') message = 'User already exists';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    updateUser(updatedUser: User) {
        return this.http.patch<User>(`${environment.API_URL}/api/users/${updatedUser.id}`, { username: updatedUser.username, firstName: updatedUser.firstName, lastName: updatedUser.lastName, email: updatedUser.email }).pipe(
            map(res => this.mapUser(res)),
            tap(user => {
                if (user.id === this.currentUser()?.id) {
                    this.currentUser.update(curr => ({ ...curr, ...user }));
                }
            }),
            catchError((err: HttpErrorResponse) => {
                const status = err.error?.errorCode;
                let message = 'An unexpected error occured';
                if (status === 'APPUSER_NOT_FOUND') message = 'User not found';
                else if (status === 'USERNAME_EXISTS') message = 'Username is already taken';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    changePassword(currentPassword: string, newPassword: string) {
        return this.http.patch<void>(`${environment.API_URL}/api/users/me/password`, { currentPassword, newPassword }).pipe(
            catchError((err: HttpErrorResponse) => {
                const status = err.error?.errorCode;
                let message = 'Failed to change password';
                if (status === 'APPUSER_NOT_FOUND') message = 'User not found';
                else if (status === 'WRONG_PASSWORD') message = 'Wrong current password';
                else if (status === 'PASSWORD_UNCHANGED') message = 'New password cannot be the same as old password';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    getAllUsers() {
        return this.http.get<any[]>(`${environment.API_URL}/api/users`).pipe(
            map(res => {
                if (!Array.isArray(res)) throw new Error('INVALID_RESPONSE');
                return res.map(u => this.mapUser(u));
            })
        );
    }

    private mapUser(user: User): User {
        return {
            ...user,
            createdAt: new Date(user.createdAt)
        };
    }

    private loadUserData() {
        return forkJoin([
            this.accountService.loadAccounts(),
            this.transactionService.loadTransactions(),
            this.cardService.loadCards()
        ]).pipe(catchError(err => {
            console.error('Failed to load user data:', err);
            return of(null);
        }));
    }
}
