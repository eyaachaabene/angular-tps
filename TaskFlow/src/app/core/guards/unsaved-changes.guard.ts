import { CanDeactivateFn } from '@angular/router';

// Contrat : le composant de la route sait dire s'il contient des modifications non enregistrées.
export interface HasUnsavedChanges {
  hasUnsavedChanges(): boolean;
}

// Guard de sortie : demande une confirmation avant de quitter un formulaire modifié.
export const unsavedChangesGuard: CanDeactivateFn<HasUnsavedChanges> = (component) =>
  !component.hasUnsavedChanges() ||
  confirm('Vous avez des modifications non enregistrées. Voulez-vous vraiment quitter cette page ?');
