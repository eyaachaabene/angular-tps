import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Un validateur Angular est une fonction : (contrôle) => erreurs | null
//   - null            : la valeur est valide
//   - { clé: true }   : la valeur est invalide ; la clé sert à choisir le message à afficher

/**
 * 1) Le titre ne doit pas contenir uniquement des espaces.
 *    « Développer la page d'accueil » → valide ; « » (espaces) → invalide.
 *    Une valeur totalement vide est laissée à Validators.required (pas de double message).
 */
export const notBlank: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const value = control.value;
  return typeof value === 'string' && value.length > 0 && value.trim().length === 0 ? { blank: true } : null;
};

/** Date du jour au format 'YYYY-MM-DD' (heure locale, comme la valeur d'un <input type="date">). */
export function todayIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * 2) La date d'échéance doit être supérieure ou égale à la date du jour.
 *    Une date passée → erreur { pastDate: true }.
 *
 *    `unchangedDate` (facultatif) : en modification, une tâche en retard garde sa date d'origine
 *    sans être bloquée ; seule une NOUVELLE date passée est refusée.
 *
 *    Les dates 'YYYY-MM-DD' se comparent correctement comme du texte (ordre alphabétique = ordre chronologique).
 */
export function notInPast(unchangedDate: () => string | undefined = () => undefined): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (!value || value === unchangedDate()) {
      return null;
    }
    return value < todayIso() ? { pastDate: true } : null;
  };
}

/**
 * 3) Validation de GROUPE (appliquée au FormGroup entier) : cohérence entre deux champs.
 *    Si le statut est « Terminé », la date d'échéance doit être renseignée.
 *    L'erreur est portée par le groupe : form.errors?.['doneNeedsDueDate'].
 */
export const doneNeedsDueDate: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const status = group.get('status')?.value;
  const dueDate = group.get('dueDate')?.value;
  return status === 'Terminé' && !dueDate ? { doneNeedsDueDate: true } : null;
};
