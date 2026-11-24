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
    expect(put.request.method).toBe('PUT');
    expect(put.request.body.id).toBe('HV5Fjuqjs4Q');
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

  it('addTask : id unique sur tous les projets, PUT du projet complet, immuable', () => {
    const before = latest[0];
    service.addTask(1, { title: 'Nouvelle', priority: 'Haute', status: 'En attente', dueDate: '2026-12-01' }).subscribe();
    const put = http.expectOne(`${api}/1`);
    expect(put.request.method).toBe('PUT');
    expect(put.request.body.tasks.map((t: { id: number }) => t.id)).toEqual([1, 3]); // 3 = max(1,2)+1
    put.flush({});
    expect(latest[0].tasks).toHaveLength(2);
    expect(before.tasks).toHaveLength(1); // l'ancien objet n'a pas été muté
  });

  it('updateTask : remplace seulement la tâche visée', () => {
    service.updateTask(2, 2, { title: 'T2 bis', priority: 'Moyenne', status: 'En cours', dueDate: '2026-11-11' }).subscribe();
    http.expectOne(`${api}/2`).flush({});
    expect(latest[1].tasks[0]).toEqual({ id: 2, title: 'T2 bis', priority: 'Moyenne', status: 'En cours', dueDate: '2026-11-11' });
    expect(latest[0].tasks[0].title).toBe('T1');
  });

  it('échec HTTP : l\'état local n\'est PAS modifié', () => {
    let failed = false;
    service.addTask(1, { title: 'Nope', priority: 'Haute', status: 'En attente', dueDate: '2026-12-01' }).subscribe({ error: () => (failed = true) });
    http.expectOne(`${api}/1`).flush('err', { status: 500, statusText: 'Server Error' });
    expect(failed).toBe(true);
    expect(latest[0].tasks).toHaveLength(1);
  });
});
