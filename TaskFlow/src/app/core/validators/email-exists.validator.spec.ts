import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserService } from '../services/user.service';
import { emailExistsValidator } from './email-exists.validator';

describe('emailExistsValidator (asynchrone)', () => {
  const emailExists = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    emailExists.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: UserService, useValue: { emailExists } }] });
  });
  afterEach(() => vi.useRealTimers());

  const control = () => TestBed.runInInjectionContext(() => new FormControl('', { asyncValidators: [emailExistsValidator()], nonNullable: true }));

  it('e-mail connu → valide ; passe par le statut PENDING pendant la vérification', async () => {
    emailExists.mockReturnValue(of(true));
    const c = control();
    c.setValue('amira@taskflow.tn');
    expect(c.pending).toBe(true);
    await vi.advanceTimersByTimeAsync(300);
    expect(c.pending).toBe(false);
    expect(c.valid).toBe(true);
  });

  it('e-mail inconnu → erreur emailNotFound', async () => {
    emailExists.mockReturnValue(of(false));
    const c = control();
    c.setValue('inconnu@x.tn');
    await vi.advanceTimersByTimeAsync(300);
    expect(c.errors).toEqual({ emailNotFound: true });
  });

  it('valeur vide → pas d\'appel API (required s\'en charge)', async () => {
    const c = control();
    c.setValue('');
    await vi.advanceTimersByTimeAsync(300);
    expect(emailExists).not.toHaveBeenCalled();
    expect(c.valid).toBe(true);
  });

  it('anti-rebond : seule la dernière saisie interroge l\'API', async () => {
    emailExists.mockReturnValue(of(true));
    const c = control();
    c.setValue('a@x.tn');
    await vi.advanceTimersByTimeAsync(100);
    c.setValue('ab@x.tn');
    await vi.advanceTimersByTimeAsync(300);
    expect(emailExists).toHaveBeenCalledTimes(1);
    expect(emailExists).toHaveBeenCalledWith('ab@x.tn');
  });

  it('API en erreur → emailCheckFailed', async () => {
    emailExists.mockReturnValue(throwError(() => new Error('down')));
    const c = control();
    c.setValue('x@x.tn');
    await vi.advanceTimersByTimeAsync(300);
    expect(c.errors).toEqual({ emailCheckFailed: true });
  });
});
