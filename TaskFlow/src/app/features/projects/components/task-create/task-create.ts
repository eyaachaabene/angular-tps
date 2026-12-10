import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NotificationService } from '../../../../core/services/notification.service';
import { ProjectService } from '../../../../core/services/project.service';
import { TaskService } from '../../../../core/services/task.service';
import { TaskForm } from '../../../tasks/components/task-form/task-form';
import type { Project } from '../../models/project.model';
import type { TaskInput } from '../../models/task.model';

// Route enfant /projects/:id/tasks/new, affichée dans le <router-outlet /> de ProjectDetails.
@Component({
  imports: [TaskForm],
  selector: 'app-task-create',
  templateUrl: './task-create.html',
})
export class TaskCreate {
  // :id vient de la route PARENTE : possible grâce à paramsInheritanceStrategy: 'always'.
  id = input.required<string>();

  private readonly taskService = inject(TaskService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly form = viewChild(TaskForm);
  private readonly projects = toSignal(inject(ProjectService).getProjects(), { initialValue: [] as Project[] });

  projectName = computed(() => this.projects().find((project) => project.id === Number(this.id()))?.name);
  saving = signal(false);
  error = signal<string | null>(null);

  onSave(value: TaskInput): void {
    this.saving.set(true);
    this.error.set(null);
    this.taskService.addTask(Number(this.id()), value).subscribe({
      next: () => {
        this.form()?.resetForm();
        this.notifications.show('Tâche ajoutée avec succès', 'success');
        this.backToProject();
      },
      error: (error: Error) => {
        this.saving.set(false);
        this.error.set(error.message);
        this.notifications.show("Échec de l'enregistrement de la tâche", 'error');
      },
    });
  }

  // Après enregistrement OU annulation : retour au détail du projet.
  backToProject(): void {
    void this.router.navigate(['/projects', this.id()]);
  }
}
