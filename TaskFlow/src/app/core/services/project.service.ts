import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import type { Project } from '../../features/projects/models/project.model';
import type { TaskDelete, TaskStatusChange } from '../../features/projects/models/task.model';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  readonly id = Math.random().toString(36).slice(2, 8);
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:3000/projects';
  private readonly projects$ = new BehaviorSubject<Project[]>([]);
  private loaded = false;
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
        this.projects$.next(projects.map((project) => ({ ...project, id: Number(project.id) })));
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
}
