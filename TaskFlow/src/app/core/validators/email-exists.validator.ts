import { inject } from '@angular/core';
import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { catchError, map, Observable, of, switchMap, timer } from 'rxjs';
import { UserService } from '../services/user.service';

// Validateur ASYNCHRONE : vérifie auprès de l'API que l'e-mail appartient à un utilisateur enregistré.
// - un validateur async retourne un Observable (ou une Promise) au lieu d'une valeur directe ;
// - pendant l'attente, le contrôle est en statut PENDING (form.pending === true) ;
// - il ne s'exécute que si les validateurs synchrones sont OK (required, email) ;
// - timer(300) = anti-rebond : Angular désabonne l'appel précédent à chaque nouvelle saisie.
// À appeler dans un contexte d'injection (initialiseur de champ d'un composant).
export function emailExistsValidator(): AsyncValidatorFn {
  const users = inject(UserService);
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const email = String(control.value ?? '').trim();
    if (!email) {
      return of(null); // "required" s'en charge
    }
    return timer(300).pipe(
      switchMap(() => users.emailExists(email)),
      map((exists) => (exists ? null : { emailNotFound: true })),
      catchError(() => of({ emailCheckFailed: true })),
    );
  };
}
