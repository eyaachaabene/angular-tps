import { FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { doneNeedsDueDate, notBlank, notInPast, todayIso } from './task.validators';

const shift = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return todayIso(d);
};

describe('notBlank', () => {
  it("« Développer la page d'accueil » est valide", () => {
    expect(notBlank(new FormControl("Développer la page d'accueil"))).toBeNull();
  });
  it('des espaces seuls sont invalides', () => {
    expect(notBlank(new FormControl('   '))).toEqual({ blank: true });
    expect(notBlank(new FormControl(' \t '))).toEqual({ blank: true });
  });
  it('vide : laissé à Validators.required', () => {
    expect(notBlank(new FormControl(''))).toBeNull();
  });
});

describe('notInPast', () => {
  it('hier → invalide, aujourd\'hui et demain → valides', () => {
    const v = notInPast();
    expect(v(new FormControl(shift(-1)))).toEqual({ pastDate: true });
    expect(v(new FormControl(shift(0)))).toBeNull();
    expect(v(new FormControl(shift(1)))).toBeNull();
  });
  it('vide → pas de message (c\'est required qui répond)', () => {
    expect(notInPast()(new FormControl(''))).toBeNull();
  });
  it('en modification, la date d\'origine (passée) est tolérée, une nouvelle date passée non', () => {
    const v = notInPast(() => '2020-01-01');
    expect(v(new FormControl('2020-01-01'))).toBeNull();
    expect(v(new FormControl('2020-01-02'))).toEqual({ pastDate: true });
  });
});

describe('doneNeedsDueDate (groupe)', () => {
  const group = (status: string, dueDate: string) =>
    new FormGroup({ status: new FormControl(status), dueDate: new FormControl(dueDate) });
  it('Terminé sans échéance → erreur de groupe', () => {
    expect(doneNeedsDueDate(group('Terminé', ''))).toEqual({ doneNeedsDueDate: true });
  });
  it('Terminé avec échéance, ou autre statut sans échéance → valide', () => {
    expect(doneNeedsDueDate(group('Terminé', '2030-01-01'))).toBeNull();
    expect(doneNeedsDueDate(group('En cours', ''))).toBeNull();
  });
});
