import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UserService } from '../../../../core/services/user.service';
import type { Task, TaskInput } from '../../../projects/models/task.model';
import { TaskForm } from './task-form';

const shift = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const future = shift(30);

const users = [
  { id: 1, name: 'Amira Ben Salah', email: 'a@x.tn', role: 'Développeur' as const, active: true },
  { id: 2, name: 'Sarra Trabelsi', email: 's@x.tn', role: 'Designer' as const, active: false },
];

const task: Task = {
  id: 3, title: 'Formulaire de contact', priority: 'Haute', status: 'En cours',
  dueDate: '2026-10-02', description: 'desc', assigneeId: 2,
};

async function type(fixture: ComponentFixture<TaskForm>, selector: string, value: string) {
  const el = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
  el.value = value;
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input'));
  el.dispatchEvent(new Event('blur'));
  fixture.detectChanges();
  await fixture.whenStable();
}

describe('TaskForm (reactive)', () => {
  let fixture: ComponentFixture<TaskForm>;
  let saved: TaskInput[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskForm],
      providers: [{ provide: UserService, useValue: { getUsers: () => of(users) } }],
    }).compileComponents();
    fixture = TestBed.createComponent(TaskForm);
    saved = [];
    fixture.componentInstance.save.subscribe((v) => saved.push(v));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  const button = () => fixture.nativeElement.querySelector('button[type=submit]') as HTMLButtonElement;
  const text = () => (fixture.nativeElement as HTMLElement).textContent ?? '';

  it('valeurs par défaut, liste des utilisateurs venant de UserService', () => {
    const c = fixture.componentInstance.form.getRawValue();
    expect(c.priority).toBe('Moyenne');
    expect(c.status).toBe('En attente');
    const options = Array.from(fixture.nativeElement.querySelectorAll('#task-assignee option')).map((o) => (o as HTMLElement).textContent?.trim());
    expect(options).toEqual(['Non assignée', 'Amira Ben Salah', 'Sarra Trabelsi']);
    expect(button().disabled).toBe(true);
    expect(button().textContent).toContain('Ajouter la tâche');
  });

  it('validation : titre min 3, description max 200, échéance obligatoire, avec style rouge', async () => {
    await type(fixture, '#task-title', 'ab');
    expect(text()).toContain('Minimum 3 caractères');
    expect((fixture.nativeElement.querySelector('#task-title') as HTMLElement).className).toContain('border-red-500');
    await type(fixture, '#task-description', 'x'.repeat(201));
    expect(text()).toContain('200 caractères maximum');
    await type(fixture, '#task-due', '');
    expect(text()).toContain("La date d'échéance est obligatoire");
  });

  it('soumission invalide : markAllAsTouched, rien n\'est émis', () => {
    fixture.componentInstance.onSubmit();
    fixture.detectChanges();
    expect(saved).toEqual([]);
    expect(text()).toContain('Le titre est obligatoire');
  });

  it('soumission valide : getRawValue() émis, assigné facultatif, reset par le parent', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await type(fixture, '#task-title', ' Nouvelle tâche ');
    await type(fixture, '#task-due', future);
    expect(button().disabled).toBe(false);
    fixture.componentInstance.onSubmit();
    expect(saved).toEqual([
      { title: 'Nouvelle tâche', description: undefined, priority: 'Moyenne', status: 'En attente', dueDate: future, assigneeId: undefined },
    ]);
    expect(fixture.componentInstance.form.getRawValue().title).toBe(' Nouvelle tâche ');// pas de reset automatique
    fixture.componentInstance.resetForm(); // appelé par le parent après succès
    expect(fixture.componentInstance.form.getRawValue().title).toBe('');
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('assigné : [ngValue] renvoie un nombre', async () => {
    await type(fixture, '#task-title', 'Tâche X');
    await type(fixture, '#task-due', future);
    const select = fixture.nativeElement.querySelector('#task-assignee') as HTMLSelectElement;
    select.selectedIndex = 1; // Amira
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    fixture.componentInstance.onSubmit();
    expect(saved[0].assigneeId).toBe(1);
    expect(typeof saved[0].assigneeId).toBe('number');
  });

  it('modification : patchValue() préremplit, libellé adapté, ré-envoi des valeurs', async () => {
    fixture.componentRef.setInput('task', task);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const v = fixture.componentInstance.form.getRawValue();
    expect(v).toEqual({ title: 'Formulaire de contact', description: 'desc', priority: 'Haute', status: 'En cours', dueDate: '2026-10-02', assigneeId: 2 });
    expect(button().textContent).toContain('Modifier la tâche');
    expect(button().disabled).toBe(false);
    fixture.componentInstance.onSubmit();
    expect(saved[0].assigneeId).toBe(2);
  });

  it('validateur : titre composé uniquement d\'espaces refusé', async () => {
    await type(fixture, '#task-title', '     ');
    expect(text()).toContain('uniquement des espaces');
  });

  it('validateur : date passée refusée, date future acceptée, message rouge', async () => {
    await type(fixture, '#task-title', 'Tâche valide');
    await type(fixture, '#task-due', shift(-1));
    expect(text()).toContain('ne peut pas être dans le passé');
    expect(button().disabled).toBe(true);
    await type(fixture, '#task-due', shift(0)); // aujourd'hui : accepté
    expect(text()).not.toContain('dans le passé');
    expect(button().disabled).toBe(false);
  });

  it('validateur de groupe : « Terminé » sans échéance → erreur de formulaire', async () => {
    await type(fixture, '#task-title', 'Tâche valide');
    await type(fixture, '#task-status', 'Terminé');
    expect(fixture.componentInstance.form.errors).toEqual({ doneNeedsDueDate: true });
    expect(text()).toContain('doit avoir une date d\'échéance');
    await type(fixture, '#task-due', future);
    expect(fixture.componentInstance.form.errors).toBeNull();
    expect(text()).not.toContain('doit avoir une date');
  });

  it('modification : la date passée d\'origine reste tolérée', async () => {
    fixture.componentRef.setInput('task', task); // dueDate 2026-10-02 (passée)
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.form.controls.dueDate.valid).toBe(true);
    await type(fixture, '#task-due', shift(-3)); // une AUTRE date passée est refusée
    expect(fixture.componentInstance.form.controls.dueDate.errors).toEqual({ pastDate: true });
  });

  it('chargement : bouton désactivé + indicateur ; erreur serveur affichée', async () => {
    await type(fixture, '#task-title', 'Tâche valide');
    await type(fixture, '#task-due', future);
    fixture.componentRef.setInput('saving', true);
    fixture.componentRef.setInput('error', 'Serveur injoignable.');
    fixture.detectChanges();
    expect(button().disabled).toBe(true);
    expect(text()).toContain('Enregistrement…');
    expect(text()).toContain('Serveur injoignable.');
    expect(fixture.nativeElement.querySelector('.animate-spin')).not.toBeNull();
    fixture.componentInstance.onSubmit();
    expect(saved).toEqual([]); // pas de double envoi
  });

  it('astérisques sur les champs obligatoires et indication « valide »', async () => {
    expect(fixture.nativeElement.querySelectorAll('label .text-red-600').length).toBe(4);
    await type(fixture, '#task-title', 'Tâche valide');
    expect((fixture.nativeElement.querySelector('#task-title') as HTMLElement).className).toContain('border-emerald-500');
  });
});
