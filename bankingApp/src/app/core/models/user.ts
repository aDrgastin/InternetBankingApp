export interface User {
    id: number;
    pin: string;
    username: string;
    firstName: string;
    lastName: string;
    email: string;
    roles: string[];
    createdAt: Date;
}
