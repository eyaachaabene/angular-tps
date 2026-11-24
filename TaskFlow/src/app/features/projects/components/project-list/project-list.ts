import { Component, computed, DestroyRef, effect, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { Project, ProjectInput } from '../../models/project.model';
import type { Task, TaskDelete, TaskEdit, TaskFilter, TaskInput, TaskStatusChange } from '../../models/task.model';
import { ProjectService } from '../../../../core/services/project.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { RecentProjectsService } from '../../../../core/services/recent-projects.service';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { TaskForm } from '../../../tasks/components/task-form/task-form';
import { ProjectCard } from '../project-card/project-card';
import { ProjectForm } from '../project-form/project-form';

@Component({
  imports: [EmptyState, FormsModule, NgClass, ProjectCard, ProjectForm, TaskForm],
  standalone: true,
  selector: 'app-project-list',
  templateUrl: './project-list.html',
})
export class ProjectList implements OnInit {
  readonly projectService = inject(ProjectService);
  private readonly notifications = inject(NotificationService);
  private readonly recentProjects = inject(RecentProjectsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly projectErrorEffect = effect(() => {
    const message = this.projectService.error();
    if (message) {
      this.notifications.show(message, 'error');
    }
  });

  projects = signal<Project[]>([]);
  searchTerm = signal('');
  taskFilter = signal<TaskFilter>('Toutes');
  filters: TaskFilter[] = ['Toutes', 'En cours', 'Terminé'];

  // ---- TP6 : état d'affichage des formulaires ----
  // projectForm : null = fermé ; { project: undefined } = création ; { project } = modification.
  projectForm = signal<{ project?: Project } | null>(null);
  // taskForm : null = fermé ; { projectId } = ajout ; { projectId, task } = modification.
  taskForm = signal<{ projectId: number; task?: Task } | null>(null);
  filteredProjects = computed(() => {
    const search = this.searchTerm().trim().toLocaleLowerCase();
    return this.projects().filter((project) =>
      project.name.toLocaleLowerCase().includes(search),
    );
  });

  ngOnInit(): void {
    console.log('ProjectList → ProjectService id =', this.projectService.id);
    this.projectService
      .getProjects()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((projects) => this.projects.set(projects));
  }

  onProjectSelected(project: Project): void {
    console.log(project);
    this.recentProjects.add(project);
  }

  onTaskStatusChange(change: TaskStatusChange): void {
    this.projectService.updateTaskStatus(change);
    this.notifications.show('Statut mis à jour : ' + change.newStatus, 'success');
  }

  onTaskDelete(change: TaskDelete): void {
    this.projectService.deleteTask(change);
  }

  openProjectForm(project?: Project): void {
    this.taskForm.set(null);
    this.projectForm.set({ project });
  }

  openTaskForm(projectId: number, task?: Task): void {
    this.projectForm.set(null);
    this.taskForm.set({ projectId, task });
  }

  closeForms(): void {
    this.projectForm.set(null);
    this.taskForm.set(null);
  }

  // Le formulaire a émis des données valides : on les enregistre via le service (HTTP).
  onProjectSave(value: ProjectInput): void {
    const editing = this.projectForm()?.project;
    const request$ = editing
      ? this.projectService.updateProject(editing.id, value)
      : this.projectService.addProject(value);

    request$.subscribe({
      next: () => {
        this.notifications.show(editing ? 'Projet modifié' : 'Projet ajouté', 'success');
        this.closeForms();
      },
      error: () => this.notifications.show("Échec de l'enregistrement du projet (API indisponible ?)", 'error'),
    });
  }

  onTaskSave(value: TaskInput): void {
    const state = this.taskForm();
    if (!state) {
      return;
    }
    const request$ = state.task
      ? this.projectService.updateTask(state.projectId, state.task.id, value)
      : this.projectService.addTask(state.projectId, value);

    request$.subscribe({
      next: () => {
        this.notifications.show(state.task ? 'Tâche modifiée' : 'Tâche ajoutée', 'success');
        this.closeForms();
      },
      error: () => this.notifications.show("Échec de l'enregistrement de la tâche (API indisponible ?)", 'error'),
    });
  }

  onTaskEdit(edit: TaskEdit): void {
    this.openTaskForm(edit.projectId, edit.task);
  }

  onProjectDelete(id: number): void {
    this.projectService.deleteProject(id);
    this.notifications.show('Projet supprimé', 'info');
  }
}
