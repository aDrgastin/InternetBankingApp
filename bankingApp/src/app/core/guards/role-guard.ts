import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth-service';

export const roleGuard = (...allowedRoles: string[]): CanActivateFn => () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const roles = authService.user()?.roles;
    if (roles && roles.some(r => allowedRoles.includes(r))) return true;
    return router.createUrlTree(['/dashboard']);
};
