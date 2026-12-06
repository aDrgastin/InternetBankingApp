import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Account } from '../../features/accounts/account';
import { catchError, EMPTY, map, tap, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AccountService {
    private readonly API_ENDPOINT = `${environment.API_URL}/api/accounts`;
    private readonly http = inject(HttpClient);

    private readonly accountsSignal = signal<Account[]>([]);
    readonly accounts = this.accountsSignal.asReadonly();
    private loaded = false;

    loadAccounts() {
        if (this.loaded) return EMPTY;
        return this.http.get<any[]>(`${this.API_ENDPOINT}/my`).pipe(
            map(res => {
                if (!Array.isArray(res)) throw new Error('INVALID_RESPONSE');
                return res.map(acc => this.mapAccount(acc));
            }),
            tap(accounts => {
                this.accountsSignal.set(accounts);
                this.loaded = true;
            })
        );
    }

    clearAccounts() {
        this.accountsSignal.set([]);
        this.loaded = false;
    }

    refetch() {
        this.loaded = false;
        return this.loadAccounts();
    }

    createAccount(ownerId: number, type: string) {
        return this.http.post<Account>(this.API_ENDPOINT, { ownerId: ownerId, type }).pipe(
            map(res => {
                return this.mapAccount(res);
            }),
            catchError((err: HttpErrorResponse) => {
                const message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to create account';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    updateAccountStatus(accountId: number, status: 'ACTIVE' | 'CLOSED') {
        return this.http.patch<{ status: string }>(`${this.API_ENDPOINT}/${accountId}/status`, { status }).pipe(
            catchError((err: HttpErrorResponse) => {
                const message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to update account status';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    getAccountsByUserId(userId: number) {
        return this.http.get<any[]>(`${this.API_ENDPOINT}/user/${userId}`).pipe(
            map(res => {
                if (!Array.isArray(res)) throw new Error('INVALID_RESPONSE');
                return res.map(a => this.mapAccount(a));
            }),
            catchError((err: HttpErrorResponse) => {
                const message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to load accounts';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    private mapAccount(acc: Account): Account {
        return {
            ...acc,
            balance: Number(acc.balance),
            createdAt: new Date(acc.createdAt)
        };
    }

    private readErrorCode(status?: string): string | null {
        if (status === 'UNKNOWN_STATUS') return 'Unknown status';
        else if (status === 'APPUSER_NOT_FOUND') return 'User not found';
        else if (status === 'UNKNOWN_ENUM' || status === 'ACCOUNTTYPE_NOT_FOUND') return 'Invalid account type';
        else if (status === 'ACCOUNT_EXISTS') return 'Account already exists';
        else return null;
    }
}
