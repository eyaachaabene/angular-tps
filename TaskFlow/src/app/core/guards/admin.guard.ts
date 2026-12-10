import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

// Guard fonctionnel : autorise /admin seulement pour un administrateur.
// Sinon on retourne un UrlTree : le routeur annule la navigation et redirige vers /projects.
export const adminGuard: CanActivateFn = () => {
  if (inject(AuthService).isAdmin()) {
    return true;
  }
  inject(NotificationService).show('Accès refusé : espace réservé aux administrateurs', 'error');
  return inject(Router).createUrlTree(['/projects']);
};
