import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { BehaviorSubject, catchError, filter, map, Observable, take, tap, throwError } from 'rxjs';
import type { Project, ProjectInput } from '../../features/projects/models/project.model';
import type { Task, TaskDelete, TaskStatusChange } from '../../features/projects/models/task.model';
import { describeHttpError } from './http-error';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  readonly id = Math.random().toString(36).slice(2, 8);
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/projects';
  private readonly projects$ = new BehaviorSubject<Project[]>([]);
  private loaded = false;
  // true dès que le premier chargement HTTP est terminé (succès ou échec) : utilisé par getProject().
  private readonly ready$ = new BehaviorSubject<boolean>(false);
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

  // TP7 : un seul projet, par son id. Attend la fin du chargement initial, puis émet UNE valeur
  // (le projet, ou undefined s'il n'existe pas) et se termine : adapté à un resolver.
  getProject(id: number): Observable<Project | undefined> {
    this.getProjects(); // déclenche le chargement la première fois
    return this.ready$.pipe(
      filter(Boolean),
      take(1),
      map(() => this.projects$.value.find((project) => project.id === id)),
    );
  }

  private load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.http.get<Project[]>(this.apiUrl).subscribe({
      next: (projects) => {
        this.projects$.next(projects.map((project) => this.normalize(project)));
        this.loading.set(false);
        this.ready$.next(true);
      },
      error: () => {
        this.error.set('Impossible de charger les projets (API indisponible).');
        this.loading.set(false);
        this.ready$.next(true);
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
  // que si le serveur répond OK. Chaque méthode retourne un Observable : le composant
  // s'abonne avec subscribe() pour afficher la confirmation ou l'erreur.
  // Les erreurs HTTP sont converties avec catchError en messages lisibles.

  // POST : ajoute un projet. Le paramètre peut être un Project complet (id et tâches sont ignorés).
  addProject(project: ProjectInput): Observable<Project> {
    const { name, description, status, startDate, budget } = project;
    // json-server v1 génère lui-même l'id (texte aléatoire) : on n'en envoie pas.
    return this.http.post<Project>(this.apiUrl, { name, description, status, startDate, budget, tasks: [] }).pipe(
      map((created) => this.normalize(created)),
      tap((created) => this.projects$.next([...this.projects$.value, created])),
      catchError((error) => throwError(() => new Error(describeHttpError(error)))),
    );
  }

  // PATCH : modifie seulement les champs envoyés (les tâches du projet restent intactes).
  updateProject(id: number, project: ProjectInput): Observable<Project> {
    const { name, description, status, startDate, budget } = project;
    const changes = { name, description, status, startDate, budget };
    return this.http.patch<Project>(`${this.apiUrl}/${this.serverIdOf(id)}`, changes).pipe(
      map(() => this.find(id)),
      map((current) => ({ ...current, ...changes })),
      tap((updated) => this.replaceProject(updated)),
      catchError((error) => throwError(() => new Error(describeHttpError(error)))),
    );
  }

  // Utilisé par TaskService. Les tâches sont imbriquées dans le projet (structure de db.json) :
  // ajouter ou modifier une tâche = envoyer le tableau `tasks` mis à jour du projet concerné.
  patchTasks(projectId: number, change: (tasks: Task[]) => Task[]): Observable<Project> {
    const current = this.projects$.value.find((project) => project.id === projectId);
    if (!current) {
      return throwError(() => new Error('Projet introuvable.'));
    }
    const tasks = change(current.tasks); // `change` retourne un NOUVEAU tableau (immuable)
    return this.http.patch<Project>(`${this.apiUrl}/${this.serverIdOf(projectId)}`, { tasks }).pipe(
      map(() => ({ ...current, tasks })),
      tap((updated) => this.replaceProject(updated)),
      catchError((error) => throwError(() => new Error(describeHttpError(error)))),
    );
  }

  // Les ids de tâches sont uniques sur l'ensemble des projets : prochain id = max + 1.
  nextTaskId(): number {
    const ids = this.projects$.value.flatMap((project) => project.tasks.map((task) => task.id));
    return Math.max(0, ...ids) + 1;
  }

  projectIdOfTask(taskId: number): number | undefined {
    return this.projects$.value.find((project) => project.tasks.some((task) => task.id === taskId))?.id;
  }

  private find(id: number): Project {
    const project = this.projects$.value.find((candidate) => candidate.id === id);
    if (!project) {
      throw new Error('Projet introuvable.');
    }
    return project;
  }

  // Mise à jour immuable de la liste : nouveau tableau, seul le projet modifié est remplacé.
  private replaceProject(updated: Project): void {
    this.projects$.next(this.projects$.value.map((project) => (project.id === updated.id ? updated : project)));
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
}
