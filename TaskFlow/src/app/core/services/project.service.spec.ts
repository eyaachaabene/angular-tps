import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Project } from '../../features/projects/models/project.model';
import { ProjectService } from './project.service';

const api = 'http://localhost:3000/projects';
const base = { description: 'Description longue', status: 'En cours' as const, startDate: '2026-09-01', budget: 1000 };

describe('ProjectService (HTTP + formulaires)', () => {
  let service: ProjectService;
  let http: HttpTestingController;
  let latest: Project[];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ProjectService);
    http = TestBed.inject(HttpTestingController);
    service.getProjects().subscribe((p) => (latest = p));
    http.expectOne(api).flush([
      { id: '1', name: 'A', ...base, tasks: [{ id: 1, title: 'T1', priority: 'Haute', status: 'En attente', dueDate: '2026-10-01' }] },
      { id: '2', name: 'B', ...base, tasks: [{ id: 2, title: 'T2', priority: 'Basse', status: 'Terminé' }] },
    ]);
  });

  it('charge et normalise les ids texte en nombres', () => {
    expect(latest.map((p) => p.id)).toEqual([1, 2]);
  });

  it('addProject : POST sans id, id serveur texte converti en nombre, état mis à jour', () => {
    let created: Project | undefined;
    service.addProject({ name: 'Nouveau', ...base }).subscribe((p) => (created = p));
    const req = http.expectOne(api);
    expect(req.request.method).toBe('POST');
    expect('id' in req.request.body).toBe(false);
    expect(req.request.body.tasks).toEqual([]);
    req.flush({ id: 'HV5Fjuqjs4Q', name: 'Nouveau', ...base, tasks: [] });
    expect(typeof created!.id).toBe('number');
    expect(latest).toHaveLength(3);
    expect(latest[2].name).toBe('Nouveau');

    // modifier ce projet : l'URL doit utiliser l'id RÉEL du serveur
    service.updateProject(created!.id, { name: 'Renommé', ...base }).subscribe();
    const put = http.expectOne(`${api}/HV5Fjuqjs4Q`);
    expect(put.request.method).toBe('PATCH');
    expect('id' in put.request.body).toBe(false);
    expect('tasks' in put.request.body).toBe(false); // PATCH : seulement les champs modifiés
    put.flush({});
    expect(latest[2].name).toBe('Renommé');
  });

  it('un id serveur non numérique donne le même nombre après rechargement', () => {
    const idOf = () => {
      let id = 0;
      service.addProject({ name: 'X', ...base }).subscribe((p) => (id = p.id));
      http.expectOne(api).flush({ id: 'abc123', name: 'X', ...base, tasks: [] });
      return id;
    };
    expect(idOf()).toBe(idOf());
  });

  it('updateProject : erreur HTTP → Error lisible, état local inchangé', () => {
    let message = '';
    service.updateProject(1, { name: 'Zzz', ...base }).subscribe({ error: (e: Error) => (message = e.message) });
    http.expectOne(`${api}/1`).flush('x', { status: 404, statusText: 'Not Found' });
    expect(message).toBe('Élément introuvable sur le serveur.');
    expect(latest[0].name).toBe('A');
  });

  it('addProject : serveur injoignable → message clair', () => {
    let message = '';
    service.addProject({ name: 'Q', ...base }).subscribe({ error: (e: Error) => (message = e.message) });
    http.expectOne(api).error(new ProgressEvent('error'), { status: 0 });
    expect(message).toContain('Serveur injoignable');
    expect(latest).toHaveLength(2);
  });

  it('patchTasks : PATCH {tasks}, immuable, projet inconnu → erreur', () => {
    const before = latest[0];
    service.patchTasks(1, (tasks) => [...tasks, { id: 9, title: 'N', priority: 'Basse', status: 'En attente' }]).subscribe();
    const req = http.expectOne(`${api}/1`);
    expect(req.request.method).toBe('PATCH');
    expect(Object.keys(req.request.body)).toEqual(['tasks']);
    req.flush({});
    expect(latest[0].tasks).toHaveLength(2);
    expect(before.tasks).toHaveLength(1);

    let message = '';
    service.patchTasks(99, (t) => t).subscribe({ error: (e: Error) => (message = e.message) });
    expect(message).toBe('Projet introuvable.');
  });

  it('nextTaskId : max sur tous les projets + 1', () => {
    expect(service.nextTaskId()).toBe(3);
  });

  it('getProject (resolver) : émet UNE fois le projet, ou undefined s\'il n\'existe pas', () => {
    const found: (Project | undefined)[] = [];
    service.getProject(2).subscribe({ next: (p) => found.push(p), complete: () => found.push(undefined) });
    expect(found[0]?.name).toBe('B');
    let missing: Project | undefined = latest[0];
    service.getProject(99).subscribe((p) => (missing = p));
    expect(missing).toBeUndefined();
  });
});
