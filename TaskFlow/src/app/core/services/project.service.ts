import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { BehaviorSubject, map, Observable, tap } from 'rxjs';
import type { Project, ProjectInput } from '../../features/projects/models/project.model';
import type { TaskDelete, TaskInput, TaskStatusChange } from '../../features/projects/models/task.model';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  readonly id = Math.random().toString(36).slice(2, 8);
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/projects';
  private readonly projects$ = new BehaviorSubject<Project[]>([]);
  private loaded = false;
  // Correspondance id numérique (utilisé dans l'application) → id réel côté serveur (json-server).
  private readonly serverIds = new Map<number, string>();
  loading = signal(false);
  error = signal<string | null>(null);

  constructor() {
    console.log('ProjectService créé, id =', this.id);
  }

  getProjects(): Observable<Project[]> {
    if (!this.loaded) {
      this.loaded = true;
      this.load();
    }
    return this.projects$.asObservable();
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http.get<Project[]>(this.apiUrl).subscribe({
      next: (projects) => {
        this.projects$.next(projects.map((project) => this.normalize(project)));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Impossible de charger les projets (API indisponible).');
        this.loading.set(false);
      },
    });
  }

  deleteProject(projectId: number): void {
    this.projects$.next(this.projects$.value.filter((project) => project.id !== projectId));
  }

  updateTaskStatus(change: TaskStatusChange): void {
    this.projects$.next(
      this.projects$.value.map((project) =>
        project.id !== change.projectId
          ? project
          : {
              ...project,
              tasks: project.tasks.map((task) =>
                task.id === change.taskId ? { ...task, status: change.newStatus } : task,
              ),
            },
      ),
    );
  }

  deleteTask(change: TaskDelete): void {
    this.projects$.next(
      this.projects$.value.map((project) =>
        project.id !== change.projectId
          ? project
          : {
              ...project,
              tasks: project.tasks.filter((task) => task.id !== change.taskId),
            },
      ),
    );
  }

  // ---- TP6 : création / modification enregistrées via HTTP (json-server) ----
  // Principe : on appelle d'abord l'API ; l'état local (BehaviorSubject) n'est mis à jour
  // que si le serveur répond OK. Le composant s'abonne pour gérer succès / échec.

  addProject(value: ProjectInput): Observable<Project> {
    // json-server v1 génère lui-même l'id (texte aléatoire) : on n'en envoie pas.
    return this.http.post<Project>(this.apiUrl, { ...value, tasks: [] }).pipe(
      map((created) => this.normalize(created)),
      tap((project) => this.projects$.next([...this.projects$.value, project])),
    );
  }

  updateProject(projectId: number, value: ProjectInput): Observable<unknown> {
    return this.saveProject(projectId, (project) => ({ ...project, ...value }));
  }

  addTask(projectId: number, value: TaskInput): Observable<unknown> {
    const allTaskIds = this.projects$.value.flatMap((project) => project.tasks.map((task) => task.id));
    const task = { ...value, id: this.nextId(allTaskIds) };
    return this.saveProject(projectId, (project) => ({ ...project, tasks: [...project.tasks, task] }));
  }

  updateTask(projectId: number, taskId: number, value: TaskInput): Observable<unknown> {
    return this.saveProject(projectId, (project) => ({
      ...project,
      tasks: project.tasks.map((task) => (task.id === taskId ? { ...value, id: taskId } : task)),
    }));
  }

  // Les tâches sont imbriquées dans le projet : modifier une tâche = remplacer le projet (PUT).
  private saveProject(projectId: number, change: (project: Project) => Project): Observable<unknown> {
    const current = this.projects$.value.find((project) => project.id === projectId);
    if (!current) {
      throw new Error(`Projet ${projectId} introuvable.`);
    }
    const updated = change(current);
    const serverId = this.serverIdOf(projectId);
    return this.http.put<Project>(`${this.apiUrl}/${serverId}`, { ...updated, id: serverId }).pipe(
      tap(() =>
        this.projects$.next(this.projects$.value.map((project) => (project.id === projectId ? updated : project))),
      ),
    );
  }

  // json-server v1 renvoie des ids texte ("1", "HV5Fjuqjs4Q"). Le modèle attend un number :
  // "1" → 1 ; un id non numérique → nombre stable calculé depuis le texte (même valeur après rechargement).
  private normalize(project: Project): Project {
    const serverId = String(project.id);
    const id = this.toNumericId(serverId);
    this.serverIds.set(id, serverId);
    return { ...project, id };
  }

  private toNumericId(serverId: string): number {
    const numeric = Number(serverId);
    if (Number.isInteger(numeric)) {
      return numeric;
    }
    let hash = 0;
    for (const char of serverId) {
      hash = (hash * 31 + char.charCodeAt(0)) % 1_000_000;
    }
    return 1_000_000 + hash; // au-dessus des ids "normaux" pour éviter toute collision
  }

  private serverIdOf(id: number): string {
    return this.serverIds.get(id) ?? String(id);
  }

  private nextId(ids: number[]): number {
    return Math.max(0, ...ids) + 1;
  }
}
