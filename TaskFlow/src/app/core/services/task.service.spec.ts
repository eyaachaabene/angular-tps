import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Project } from '../../features/projects/models/project.model';
import { ProjectService } from './project.service';
import { TaskService } from './task.service';

const api = 'http://localhost:3000/projects';
const base = { description: 'Description longue', status: 'En cours' as const, startDate: '2026-09-01', budget: 1000 };

describe('TaskService (tâches imbriquées dans les projets)', () => {
  let tasks: TaskService;
  let http: HttpTestingController;
  let latest: Project[];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    tasks = TestBed.inject(TaskService);
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(ProjectService).getProjects().subscribe((p) => (latest = p));
    http.expectOne(api).flush([
      { id: '1', name: 'A', ...base, tasks: [{ id: 1, title: 'T1', priority: 'Haute', status: 'En attente', dueDate: '2026-10-01' }] },
      { id: '2', name: 'B', ...base, tasks: [{ id: 2, title: 'T2', priority: 'Basse', status: 'Terminé' }] },
    ]);
  });

  it('addTask : id unique, PATCH du tableau tasks, état mis à jour sans muter', () => {
    const before = latest[0];
    let created: { id: number } | undefined;
    tasks.addTask(1, { title: 'Nouvelle', priority: 'Haute', status: 'En attente', dueDate: '2030-01-01' }).subscribe((t) => (created = t));
    const req = http.expectOne(`${api}/1`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body.tasks.map((t: { id: number }) => t.id)).toEqual([1, 3]);
    req.flush({});
    expect(created!.id).toBe(3);
    expect(latest[0].tasks).toHaveLength(2);
    expect(before.tasks).toHaveLength(1);
  });

  it('updateTask : retrouve le projet de la tâche et remplace seulement celle-ci', () => {
    tasks.updateTask(2, { id: 2, title: 'T2 bis', priority: 'Moyenne', status: 'En cours', dueDate: '2030-01-01' }).subscribe();
    const req = http.expectOne(`${api}/2`);
    expect(req.request.method).toBe('PATCH');
    req.flush({});
    expect(latest[1].tasks[0].title).toBe('T2 bis');
    expect(latest[0].tasks[0].title).toBe('T1');
  });

  it('updateTask : tâche inconnue → erreur', () => {
    let message = '';
    tasks.updateTask(99, { id: 99, title: 'x', priority: 'Basse', status: 'En attente' }).subscribe({ error: (e: Error) => (message = e.message) });
    expect(message).toBe('Tâche introuvable.');
  });

  it('échec HTTP : message lisible et état inchangé', () => {
    let message = '';
    tasks.addTask(1, { title: 'Nope', priority: 'Haute', status: 'En attente', dueDate: '2030-01-01' }).subscribe({ error: (e: Error) => (message = e.message) });
    http.expectOne(`${api}/1`).flush('err', { status: 500, statusText: 'Server Error' });
    expect(message).toContain('Erreur du serveur');
    expect(latest[0].tasks).toHaveLength(1);
  });
});
