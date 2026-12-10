import { HttpErrorResponse } from '@angular/common/http';

// Transforme une erreur HTTP technique en message lisible pour l'utilisateur.
export function describeHttpError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Serveur injoignable. Vérifiez que l’API est lancée (npm run api).';
    }
    if (error.status === 404) {
      return 'Élément introuvable sur le serveur.';
    }
    if (error.status >= 500) {
      return 'Erreur du serveur. Réessayez plus tard.';
    }
    return `Requête refusée par le serveur (code ${error.status}).`;
  }
  return error instanceof Error ? error.message : 'Une erreur inattendue est survenue.';
}
