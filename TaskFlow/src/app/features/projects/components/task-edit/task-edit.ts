import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NotificationService } from '../../../../core/services/notification.service';
import { ProjectService } from '../../../../core/services/project.service';
import { TaskService } from '../../../../core/services/task.service';
import { TaskForm } from '../../../tasks/components/task-form/task-form';
import type { Project } from '../../models/project.model';
import type { Task, TaskInput } from '../../models/task.model';

// Route enfant /projects/:id/tasks/:taskId/edit, affichée dans le <router-outlet /> de ProjectDetails.
@Component({
  imports: [TaskForm],
  selector: 'app-task-edit',
  templateUrl: './task-edit.html',
})
export class TaskEdit {
  // Les deux paramètres arrivent en input() : :id (route parente) et :taskId (cette route).
  id = input.required<string>();
  taskId = input.required<string>();

  private readonly taskService = inject(TaskService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly form = viewChild(TaskForm);
  private readonly projects = toSignal(inject(ProjectService).getProjects(), { initialValue: [] as Project[] });

  private readonly project = computed(() => this.projects().find((project) => project.id === Number(this.id())));
  projectName = computed(() => this.project()?.name);
  task = computed<Task | undefined>(() => this.project()?.tasks.find((task) => task.id === Number(this.taskId())));

  saving = signal(false);
  error = signal<string | null>(null);

  onSave(task: Task, value: TaskInput): void {
    this.saving.set(true);
    this.error.set(null);
    // On n'écrase jamais l'ancienne tâche : on envoie un NOUVEL objet { ...valeurs, id }.
    this.taskService.updateTask(task.id, { ...value, id: task.id }).subscribe({
      next: () => {
        this.form()?.resetForm();
        this.notifications.show('Tâche modifiée avec succès', 'success');
        this.backToProject();
      },
      error: (error: Error) => {
        this.saving.set(false);
        this.error.set(error.message);
        this.notifications.show("Échec de l'enregistrement de la tâche", 'error');
      },
    });
  }

  backToProject(): void {
    void this.router.navigate(['/projects', this.id()]);
  }
}
