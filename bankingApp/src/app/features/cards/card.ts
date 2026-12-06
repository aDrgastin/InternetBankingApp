export interface Card {
    id: number;
    accountId: number;
    iban: string;
    accountStatus: 'ACTIVE' | 'CLOSED' | 'BLOCKED';
    accountType: 'CHECKING' | 'SAVINGS';
    number: string;
    type: 'DEBIT' | 'CREDIT';
    status: 'ACTIVE' | 'BLOCKED' | 'EXPIRED';
    expiryDate: Date;
    createdAt: Date;
}
