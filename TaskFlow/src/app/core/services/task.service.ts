import { inject, Injectable } from '@angular/core';
import { map, Observable, throwError } from 'rxjs';
import type { Task, TaskInput } from '../../features/projects/models/task.model';
import { ProjectService } from './project.service';

// Dans db.json, les tâches sont imbriquées dans leur projet (il n'existe pas de ressource /tasks).
// TaskService s'appuie donc sur ProjectService : il calcule le nouveau tableau de tâches,
// et ProjectService l'envoie au serveur (PATCH) puis met à jour l'état partagé.
@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly projectService = inject(ProjectService);

  // Ajoute une tâche au projet concerné.
  addTask(projectId: number, task: TaskInput): Observable<Task> {
    const created: Task = { ...task, id: this.projectService.nextTaskId() };
    return this.projectService
      .patchTasks(projectId, (tasks) => [...tasks, created])
      .pipe(map(() => created));
  }

  // Modifie une tâche existante. Le projet est retrouvé grâce à l'id de la tâche.
  updateTask(id: number, task: Task): Observable<Task> {
    const projectId = this.projectService.projectIdOfTask(id);
    if (projectId === undefined) {
      return throwError(() => new Error('Tâche introuvable.'));
    }
    const updated: Task = { ...task, id };
    return this.projectService
      .patchTasks(projectId, (tasks) => tasks.map((existing) => (existing.id === id ? updated : existing)))
      .pipe(map(() => updated));
  }
}
