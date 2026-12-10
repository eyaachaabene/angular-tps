import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { NotificationService } from '../../../../core/services/notification.service';
import { ProjectService } from '../../../../core/services/project.service';
import type { CommentInput, ProjectComment } from '../../models/comment.model';
import type { Project } from '../../models/project.model';
import type { TaskDelete, TaskStatusChange } from '../../models/task.model';
import { CommentForm } from '../comment-form/comment-form';
import { TaskList } from '../task-list/task-list';

// Route /projects/:id : détails d'un projet et de ses tâches.
// Le projet est chargé PAR LE ROUTEUR (projectResolver) : le composant le reçoit dans un input()
// (route.data → input grâce à withComponentInputBinding) et ne charge plus rien lui-même.
@Component({
  imports: [CommentForm, CurrencyPipe, DatePipe, RouterLink, RouterOutlet, TaskList],
  selector: 'app-project-details',
  templateUrl: './project-details.html',
})
export class ProjectDetails {
  project = input.required<Project>();

  private readonly projectService = inject(ProjectService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  // Commentaires gardés en mémoire (non persistés), rangés par projet.
  private readonly commentsByProject = signal<Record<number, ProjectComment[]>>({});
  comments = computed(() => this.commentsByProject()[this.project().id] ?? []);
  completedCount = computed(() => this.project().tasks.filter((task) => task.status === 'Terminé').length);

  onTaskStatusChange(change: TaskStatusChange): void {
    this.projectService.updateTaskStatus(change);
    this.notifications.show('Statut mis à jour : ' + change.newStatus, 'success');
    this.refresh();
  }

  onTaskDelete(change: TaskDelete): void {
    this.projectService.deleteTask(change);
    this.refresh();
  }

  addComment(input: CommentInput): void {
    const projectId = this.project().id;
    const comment: ProjectComment = { ...input, id: Date.now(), createdAt: new Date().toISOString() };
    this.commentsByProject.update((all) => ({ ...all, [projectId]: [comment, ...(all[projectId] ?? [])] }));
    this.notifications.show('Commentaire ajouté', 'success');
  }

  // Le projet vient du resolver : pour afficher un changement fait ici (statut, suppression),
  // on relance la navigation vers la MÊME URL (runGuardsAndResolvers: 'always' → le resolver se ré-exécute).
  private refresh(): void {
    void this.router.navigateByUrl(this.router.url, { onSameUrlNavigation: 'reload' });
  }
}
