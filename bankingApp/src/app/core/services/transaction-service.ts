import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Transaction } from '../../features/transactions/transaction';
import { catchError, EMPTY, map, tap, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class TransactionService {
    private readonly API_ENDPOINT = `${environment.API_URL}/api/transactions`;
    private readonly http = inject(HttpClient);

    private readonly transactionsSignal = signal<Transaction[]>([]);
    readonly transactions = this.transactionsSignal.asReadonly();
    private loaded = false;

    loadTransactions() {
        if (this.loaded) return EMPTY;
        return this.http.get<any[]>(`${this.API_ENDPOINT}/my`).pipe(
            map(res => {
                if (!Array.isArray(res)) throw new Error('INVALID_RESPONSE');
                return res.map(t => this.mapTransaction(t));
            }),
            tap(transactions => {
                this.transactionsSignal.set(transactions);
                this.loaded = true;
            })
        );
    }

    clearTransactions() {
        this.transactionsSignal.set([]);
        this.loaded = false;
    }

    refetch() {
        this.loaded = false;
        return this.loadTransactions();
    }

    getTransactionsByAccId(accId: number) {
        return this.http.get<{ status: string, transactions: any[] }>(`${this.API_ENDPOINT}/account/${accId}`).pipe(
            map(res => {
                if (!Array.isArray(res.transactions)) throw new Error('INVALID_RESPONSE');
                return res.transactions.map(t => this.mapTransaction(t));
            }),
            catchError((err: HttpErrorResponse) => {
                let message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to fetch transactions';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    transferFunds(fromAccId: number, toIban: string, amount: number, description: string | null) {
        return this.http.post<{ status: string }>(`${this.API_ENDPOINT}/transfer`, { fromAccountId: fromAccId, toIban, amount, description }).pipe(
            catchError((err: HttpErrorResponse) => {
                let message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to transfer funds';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    posPayout(fromAccId: number, toIban: string, amount: number, description: string | null) {
        return this.http.post<{ status: string }>(`${this.API_ENDPOINT}/pos`, { fromAccId, toIban, amount, description }).pipe(
            catchError((err: HttpErrorResponse) => {
                let message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to do a POS payout';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    withdraw(accId: number, amount: number, description: string | null) {
        return this.http.post<{ status: string }>(`${this.API_ENDPOINT}/withdraw/${accId}`, { amount, description }).pipe(
            catchError((err: HttpErrorResponse) => {
                let message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to withdraw funds';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    deposit(accId: number, amount: number, description: string | null) {
        return this.http.post<{ status: string }>(`${this.API_ENDPOINT}/deposit/${accId}`, { amount, description }).pipe(
            catchError((err: HttpErrorResponse) => {
                let message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to deposit funds';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    private mapTransaction(t: Transaction): Transaction {
        return {
            ...t,
            amount: Number(t.amount),
            timestamp: new Date(t.timestamp)
        };
    }

    private readErrorCode(status?: string): string | null {
        if (status === 'ACCOUNT_NOT_FOUND') return 'Account not found';
        else if (status === 'FORBIDDEN_OPERATION') return 'Forbidden operation';
        else if (status === 'INSUFFICIENT_FUNDS') return 'Insufficient funds';
        else if (status === 'SOURCE_ACCOUNT_NOT_ACTIVE') return 'Source account is not active';
        else if (status === 'CARD_NOT_ACTIVE') return 'Card not active';
        else if (status === 'ACCOUNT_NOT_ACTIVE') return 'Account is not active';
        else if (status === 'DESTINATION_UNAVAILABLE') return 'Destination account unavailable';
        else return null;
    }
}
