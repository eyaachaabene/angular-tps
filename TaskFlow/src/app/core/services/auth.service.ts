import { Injectable, signal } from '@angular/core';

// Authentification SIMULÉE (TP7 partie 6) : aucun serveur, juste un signal.
// Le bouton de la barre de navigation bascule la valeur pour tester le guard.
@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly isAdmin = signal(false);

  toggleAdmin(): void {
    this.isAdmin.update((value) => !value);
  }
}
