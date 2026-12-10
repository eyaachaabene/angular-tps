import { Component, inject, output } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { emailExistsValidator } from '../../../../core/validators/email-exists.validator';
import { ShowErrorDirective } from '../../../../shared/directives/show-error.directive';
import type { CommentInput } from '../../models/comment.model';

// Bonus TP7 : formulaire réactif de commentaire avec validation asynchrone de l'e-mail.
@Component({
  imports: [ReactiveFormsModule, ShowErrorDirective],
  selector: 'app-comment-form',
  templateUrl: './comment-form.html',
})
export class CommentForm {
  private readonly fb = inject(FormBuilder);
  commentAdded = output<CommentInput>();

  form = this.fb.nonNullable.group({
    author: ['', [Validators.required]],
    // 3ᵉ argument de FormControl = validateurs ASYNCHRONES (exécutés après les synchrones).
    email: ['', [Validators.required, Validators.email], [emailExistsValidator()]],
    content: ['', [Validators.required, Validators.minLength(10)]],
  });

  onSubmit(): void {
    // Le bouton est désactivé si invalide OU en cours de validation, mais Entrée peut soumettre : on revérifie.
    if (this.form.invalid || this.form.pending) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();
    this.commentAdded.emit({ author: raw.author.trim(), email: raw.email.trim(), content: raw.content.trim() });
    this.form.reset(); // remise à zéro (valeurs, touched/dirty et statut)
  }
}
