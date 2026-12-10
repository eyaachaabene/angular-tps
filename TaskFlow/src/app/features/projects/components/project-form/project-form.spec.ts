import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, vi } from 'vitest';
import type { Project, ProjectInput } from '../../models/project.model';
import { ProjectForm } from './project-form';

const sample: Project = {
  id: 7,
  name: 'Refonte du site',
  description: 'Nouvelle identité visuelle',
  status: 'En cours',
  startDate: '2026-09-01',
  budget: 15000,
  tasks: [],
};

async function setValue(fixture: ComponentFixture<ProjectForm>, selector: string, value: string) {
  const el = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
  el.value = value;
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input'));
  el.dispatchEvent(new Event('blur'));
  fixture.detectChanges();
  await fixture.whenStable();
}

describe('ProjectForm (template-driven)', () => {
  let fixture: ComponentFixture<ProjectForm>;
  let saved: ProjectInput[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ProjectForm] }).compileComponents();
    fixture = TestBed.createComponent(ProjectForm);
    saved = [];
    fixture.componentInstance.save.subscribe((v) => saved.push(v));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  const button = () => fixture.nativeElement.querySelector('button[type=submit]') as HTMLButtonElement;
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('création : formulaire vide, bouton désactivé, libellé "Ajouter le projet"', () => {
    expect(button().disabled).toBe(true);
    expect(button().textContent).toContain('Ajouter le projet');
    expect(text()).not.toContain('est obligatoire'); // pas d'erreur avant interaction
  });

  it('affiche les erreurs adaptées après interaction (touched/dirty)', async () => {
    await setValue(fixture, '#project-name', 'ab');
    expect(text()).toContain('Minimum 3 caractères');
    await setValue(fixture, '#project-name', '');
    expect(text()).toContain('Le nom est obligatoire');
    await setValue(fixture, '#project-description', 'court');
    expect(text()).toContain('Minimum 10 caractères');
    await setValue(fixture, '#project-budget', '0');
    expect(text()).toContain('supérieur à 0');
  });

  it('formulaire valide : bouton activé, onSubmit émet, puis resetForm() vide les champs', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await setValue(fixture, '#project-name', '  Mon projet ');
    await setValue(fixture, '#project-description', 'Une description assez longue');
    await setValue(fixture, '#project-status', 'En cours');
    await setValue(fixture, '#project-start', '2026-12-01');
    await setValue(fixture, '#project-budget', '2500');
    expect(button().disabled).toBe(false);

    button().click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(saved).toEqual([
      { name: 'Mon projet', description: 'Une description assez longue', status: 'En cours', startDate: '2026-12-01', budget: 2500 },
    ]);
    expect(log).toHaveBeenCalled();
    // pas de reset automatique : la saisie est conservée tant que le parent n'a pas confirmé l'enregistrement
    expect((fixture.nativeElement.querySelector('#project-name') as HTMLInputElement).value).toBe('  Mon projet ');
    fixture.componentInstance.resetForm();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('#project-name') as HTMLInputElement).value).toBe('');
    expect(button().disabled).toBe(true);
    expect(text()).not.toContain('est obligatoire'); // formulaire remis à l'état "intact"
    log.mockRestore();
  });

  it('modification : préremplit les champs et change le libellé du bouton', async () => {
    fixture.componentRef.setInput('project', sample);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const v = (s: string) => (fixture.nativeElement.querySelector(s) as HTMLInputElement).value;
    expect(v('#project-name')).toBe('Refonte du site');
    expect(v('#project-status')).toBe('En cours');
    expect(v('#project-start')).toBe('2026-09-01');
    expect(v('#project-budget')).toBe('15000');
    expect(button().textContent).toContain('Modifier le projet');
    expect(button().disabled).toBe(false);
  });

  it('chaque ngModelGroup a son propre état', async () => {
    const badges = () => Array.from(fixture.nativeElement.querySelectorAll('legend span')).map((e) => (e as HTMLElement).textContent?.trim());
    expect(badges()).toEqual(['incomplet', 'incomplet']);
    await setValue(fixture, '#project-budget', '100');
    expect(badges()).toEqual(['incomplet', 'valide']); // finances OK, général pas encore
  });
});
