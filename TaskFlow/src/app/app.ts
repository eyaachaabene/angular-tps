import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { FavoritesService } from './core/services/favorites.service';
import { RecentProjectsService } from './core/services/recent-projects.service';
import { ThemeService } from './core/services/theme.service';
import { NotificationToast } from './shared/components/notification-toast/notification-toast';

@Component({
  imports: [NotificationToast, RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  readonly favorites = inject(FavoritesService);
  readonly recent = inject(RecentProjectsService);
  readonly theme = inject(ThemeService);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  // Vrai entre le début et la fin d'une navigation : affiche l'indicateur de chargement.
  navigating = signal(false);

  constructor() {
    // Router.events : flux de tous les événements du routeur.
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.navigating.set(true);
      } else if (event instanceof NavigationEnd) {
        this.navigating.set(false);
        // urlAfterRedirects : URL FINALE (après redirections), ex. '/' → '/projects'.
        console.log('Navigation réussie →', event.urlAfterRedirects);
      } else if (event instanceof NavigationCancel || event instanceof NavigationError) {
        // Annulée (guard, redirection) ou en erreur : on masque aussi l'indicateur.
        this.navigating.set(false);
      }
    });
  }
}
