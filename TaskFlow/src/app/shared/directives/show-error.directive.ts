import { Directive, DoCheck, ElementRef, inject, input, OnDestroy, Renderer2 } from '@angular/core';
import { NgControl, ValidationErrors } from '@angular/forms';

type Messages = Record<string, string | ((error: any) => string)>;

const DEFAULT_MESSAGES: Messages = {
  required: 'Ce champ est obligatoire.',
  email: "Adresse e-mail invalide.",
  minlength: (error) => `Minimum ${error.requiredLength} caractères (${error.actualLength}/${error.requiredLength}).`,
  maxlength: (error) => `Maximum ${error.requiredLength} caractères.`,
  emailNotFound: 'Aucun utilisateur enregistré avec cette adresse e-mail.',
  emailCheckFailed: "Vérification impossible (API indisponible ?).",
};

// Directive d'attribut à poser sur un champ de formulaire (formControlName / ngModel) :
//   <input formControlName="email" appShowError />
// Elle injecte le NgControl du champ et :
//   - affiche le premier message d'erreur sous le champ, une fois le champ touché ou modifié ;
//   - colore la bordure en rouge (erreur) ou en vert (valide) ;
//   - indique "Vérification en cours…" pendant une validation asynchrone.
// Des messages personnalisés peuvent être fournis : [appShowError]="{ required: '…' }".
@Directive({ selector: '[appShowError]' })
export class ShowErrorDirective implements DoCheck, OnDestroy {
  appShowError = input<Messages | ''>({});

  private readonly control = inject(NgControl);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly renderer = inject(Renderer2);
  private messageElement: HTMLElement | null = null;
  private lastState = '';

  // Exécuté à chaque détection de changements : on ne touche au DOM que si l'état affiché change.
  ngDoCheck(): void {
    const control = this.control.control;
    if (!control) {
      return;
    }
    const interacted = control.touched || control.dirty;
    const state: 'neutral' | 'error' | 'valid' | 'pending' = !interacted
      ? 'neutral'
      : control.pending
        ? 'pending'
        : control.invalid
          ? 'error'
          : 'valid';
    const message = state === 'error' ? this.messageFor(control.errors) : state === 'pending' ? 'Vérification en cours…' : '';

    const key = `${state}|${message}`;
    if (key === this.lastState) {
      return;
    }
    this.lastState = key;
    this.render(state, message);
  }

  ngOnDestroy(): void {
    this.messageElement?.remove();
  }

  private messageFor(errors: ValidationErrors | null): string {
    const custom = this.appShowError() || {};
    const messages = { ...DEFAULT_MESSAGES, ...custom };
    const firstKey = Object.keys(errors ?? {})[0];
    if (!firstKey) {
      return '';
    }
    const entry = messages[firstKey];
    if (typeof entry === 'function') {
      return entry(errors![firstKey]);
    }
    return entry ?? 'Valeur invalide.';
  }

  private render(state: string, message: string): void {
    const el = this.host.nativeElement;
    for (const name of ['border-red-500', 'border-emerald-500', 'border-slate-300']) {
      this.renderer.removeClass(el, name);
    }
    this.renderer.addClass(
      el,
      state === 'error' ? 'border-red-500' : state === 'valid' ? 'border-emerald-500' : 'border-slate-300',
    );
    this.renderer.setAttribute(el, 'aria-invalid', String(state === 'error'));

    if (!message) {
      this.messageElement?.remove();
      this.messageElement = null;
      return;
    }
    if (!this.messageElement) {
      this.messageElement = this.renderer.createElement('p');
      this.renderer.setAttribute(this.messageElement, 'role', 'alert');
      this.renderer.insertBefore(el.parentNode, this.messageElement, el.nextSibling);
    }
    const target = this.messageElement!;
    target.className = `mt-1 text-xs ${state === 'pending' ? 'text-slate-500' : 'text-red-600'}`;
    target.textContent = message;
  }
}
