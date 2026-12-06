import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Card } from '../../features/cards/card';
import { catchError, EMPTY, map, tap, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class CardService {
    private readonly API_ENDPOINT = `${environment.API_URL}/api/cards`;
    private readonly http = inject(HttpClient);

    private readonly cardsSignal = signal<Card[]>([]);
    readonly cards = this.cardsSignal.asReadonly();
    private loaded = false;

    loadCards() {
        if (this.loaded) return EMPTY;
        return this.http.get<any[]>(`${this.API_ENDPOINT}/my`).pipe(
            map(res => {
                if (!Array.isArray(res)) throw new Error('INVALID_RESPONSE');
                return res.map(c => this.mapCard(c));
            }),
            tap(cards => {
                this.cardsSignal.set(cards);
                this.loaded = true;
            })
        );
    }

    clearCards() {
        this.cardsSignal.set([]);
        this.loaded = false;
    }

    refetch() {
        this.loaded = false;
        return this.loadCards();
    }

    updateCardStatus(cardId: number, newStatus: string) {
        return this.http.patch<Card>(`${this.API_ENDPOINT}/${cardId}/status`, { status: newStatus }).pipe(
            map(res => {
                if (!res) throw new Error('INVALID_RESPONSE');
                return this.mapCard(res);
            }),
            tap(card => {
                if (this.cardsSignal().some(c => c.id === card.id)) {
                    this.cardsSignal.update(cards =>
                        cards.map(c => c.id === card.id ? card : c)
                    );
                }
            }),
            catchError((err: HttpErrorResponse) => {
                const message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to update status';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    createCard(accountId: number, type: string) {
        return this.http.post<Card>(`${this.API_ENDPOINT}`, { accountId, type }).pipe(
            map(res => {
                if (!res) throw new Error('INVALID_RESPONSE');
                return this.mapCard(res);
            }),
            catchError((err: HttpErrorResponse) => {
                const message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to create a card';
                return throwError(() => new Error(message, { cause: err }));
            })
        )
    }

    getCardsByUserId(userId: number) {
        return this.http.get<any[]>(`${this.API_ENDPOINT}/user/${userId}`).pipe(
            map(res => {
                if (!Array.isArray(res)) throw new Error('INVALID_RESPONSE');
                return res.map(c => this.mapCard(c));
            }),
            catchError((err: HttpErrorResponse) => {
                const message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to load user cards';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    getCardById(cardId: number) {
        return this.http.get<{ status: string, card: Card }>(`${this.API_ENDPOINT}/${cardId}`).pipe(
            map(res => {
                if (!res.card) throw new Error('INVALID_RESPONSE');
                return this.mapCard(res.card);
            }),
            catchError((err: HttpErrorResponse) => {
                const message = this.readErrorCode(err.error?.errorCode) ?? 'Failed to load cards';
                return throwError(() => new Error(message, { cause: err }));
            })
        );
    }

    private mapCard(card: Card): Card {
        return {
            ...card,
            expiryDate: new Date(card.expiryDate),
            createdAt: new Date(card.createdAt)
        };
    }

    private readErrorCode(status?: string): string | null {
        if (status === 'FORBIDDEN_OPERATION') return 'Forbidden';
        else if (status === 'APPUSER_NOT_FOUND') return 'User doesnt exist';
        else if (status === 'ACCOUNT_NOT_FOUND') return 'Account not found';
        else if (status === 'CARD_EXISTS') return 'Card already exists';
        else if (status === 'CARD_NOT_FOUND') return 'Card not found';
        else if (status === 'INVALID_STATUS' || status === 'UNKNOWN_ENUM') return 'Invalid status value';
        else return null;
    }
}
