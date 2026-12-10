import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserService } from '../../../../core/services/user.service';
import type { CommentInput } from '../../models/comment.model';
import { CommentForm } from './comment-form';

describe('CommentForm (réactif + validation async)', () => {
  let fixture: ComponentFixture<CommentForm>;
  let added: CommentInput[];
  const emailExists = vi.fn((email: string) => of(email === 'amira@taskflow.tn'));

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [CommentForm],
      providers: [{ provide: UserService, useValue: { emailExists } }],
    }).compileComponents();
    fixture = TestBed.createComponent(CommentForm);
    added = [];
    fixture.componentInstance.commentAdded.subscribe((c) => added.push(c));
    fixture.detectChanges();
  });
  afterEach(() => vi.useRealTimers());

  const button = () => fixture.nativeElement.querySelector('button[type=submit]') as HTMLButtonElement;
  async function type(selector: string, value: string) {
    const el = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    el.value = value;
    el.dispatchEvent(new Event('input'));
    el.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  }
  const settle = async () => {
    await vi.advanceTimersByTimeAsync(400);
    fixture.detectChanges();
  };

  it('bouton « Ajouter commentaire » désactivé au départ', () => {
    expect(button().textContent).toContain('Ajouter commentaire');
    expect(button().disabled).toBe(true);
  });

  it('bouton désactivé pendant la validation async, puis activé si tout est valide', async () => {
    await type('#comment-author', 'Eya');
    await type('#comment-content', 'Un commentaire assez long');
    await type('#comment-email', 'amira@taskflow.tn');
    expect(fixture.componentInstance.form.pending).toBe(true);
    expect(button().disabled).toBe(true);
    await settle();
    expect(fixture.componentInstance.form.valid).toBe(true);
    expect(button().disabled).toBe(false);
  });

  it('e-mail inconnu : erreur affichée par ShowErrorDirective, bouton désactivé', async () => {
    await type('#comment-author', 'Eya');
    await type('#comment-content', 'Un commentaire assez long');
    await type('#comment-email', 'inconnu@x.tn');
    await settle();
    expect(fixture.nativeElement.textContent).toContain('Aucun utilisateur enregistré');
    expect(button().disabled).toBe(true);
  });

  it('erreurs de validation synchrones : e-mail invalide, commentaire trop court', async () => {
    await type('#comment-email', 'pas-un-email');
    await type('#comment-content', 'court');
    expect(fixture.nativeElement.textContent).toContain('Adresse e-mail invalide');
    expect(fixture.nativeElement.textContent).toContain('Minimum 10 caractères (5/10)');
    expect(emailExists).not.toHaveBeenCalled(); // l'async ne s'exécute qu'après les validateurs synchrones
  });

  it('ajout : émet le commentaire puis réinitialise le formulaire', async () => {
    await type('#comment-author', ' Eya ');
    await type('#comment-content', 'Un commentaire assez long');
    await type('#comment-email', 'amira@taskflow.tn');
    await settle();
    button().click();
    fixture.detectChanges();
    expect(added).toEqual([{ author: 'Eya', email: 'amira@taskflow.tn', content: 'Un commentaire assez long' }]);
    expect(fixture.componentInstance.form.getRawValue()).toEqual({ author: '', email: '', content: '' });
    expect(fixture.componentInstance.form.pristine).toBe(true);
    expect(button().disabled).toBe(true);
  });
});
