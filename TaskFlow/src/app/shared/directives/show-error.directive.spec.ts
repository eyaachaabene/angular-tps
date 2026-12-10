import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { beforeEach, describe, expect, it } from 'vitest';
import { ShowErrorDirective } from './show-error.directive';

@Component({
  imports: [ReactiveFormsModule, ShowErrorDirective],
  template: `<div><input [formControl]="control" appShowError class="border-slate-300" /></div>`,
})
class Host {
  control = new FormControl('', [Validators.required, Validators.minLength(5)]);
}

describe('ShowErrorDirective', () => {
  let fixture: ComponentFixture<Host>;
  const input = () => fixture.nativeElement.querySelector('input') as HTMLInputElement;
  const message = () => fixture.nativeElement.querySelector('p[role=alert]') as HTMLElement | null;

  beforeEach(() => {
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
  });

  it('rien n\'est affiché tant que le champ est intact', () => {
    expect(message()).toBeNull();
    expect(input().className).toContain('border-slate-300');
  });

  it('champ touché et invalide : message + bordure rouge', () => {
    fixture.componentInstance.control.markAsTouched();
    fixture.detectChanges();
    expect(message()?.textContent).toBe('Ce champ est obligatoire.');
    expect(input().className).toContain('border-red-500');
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('message minlength avec compteur, puis bordure verte quand valide', () => {
    const control = fixture.componentInstance.control;
    control.setValue('abc');
    control.markAsDirty();
    fixture.detectChanges();
    expect(message()?.textContent).toBe('Minimum 5 caractères (3/5).');
    control.setValue('abcdef');
    fixture.detectChanges();
    expect(message()).toBeNull();
    expect(input().className).toContain('border-emerald-500');
    expect(input().className).not.toContain('border-slate-300');
  });
});
