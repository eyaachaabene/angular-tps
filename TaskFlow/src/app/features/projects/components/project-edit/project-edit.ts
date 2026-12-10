import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import type { HasUnsavedChanges } from '../../../../core/guards/unsaved-changes.guard';
import { NotificationService } from '../../../../core/services/notification.service';
import { ProjectService } from '../../../../core/services/project.service';
import { NotFound } from '../../../../shared/components/not-found/not-found';
import type { Project, ProjectInput } from '../../models/project.model';
import { ProjectForm } from '../project-form/project-form';

// Route /projects/:id/edit : ProjectForm en mode modification.
@Component({
  imports: [NotFound, ProjectForm, RouterLink],
  selector: 'app-project-edit',
  templateUrl: './project-edit.html',
})
export class ProjectEdit implements HasUnsavedChanges {
  // Paramètre de route :id, reçu directement dans un input() (withComponentInputBinding).
  // Les paramètres d'URL sont toujours du texte.
  id = input.required<string>();

  protected readonly projectService = inject(ProjectService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly form = viewChild(ProjectForm);

  private readonly projects = toSignal(this.projectService.getProjects(), { initialValue: [] as Project[] });
  // computed : se recalcule tout seul quand l'id de l'URL change (même composant réutilisé par le routeur).
  project = computed(() => this.projects().find((project) => project.id === Number(this.id())));

  saving = signal(false);
  error = signal<string | null>(null);

  hasUnsavedChanges(): boolean {
    return this.form()?.hasUnsavedChanges() ?? false;
  }

  onSave(project: Project, value: ProjectInput): void {
    this.saving.set(true);
    this.error.set(null);
    this.projectService.updateProject(project.id, value).subscribe({
      next: () => {
        this.form()?.resetForm();
        this.notifications.show('Projet modifié avec succès', 'success');
        void this.router.navigate(['/projects', project.id]); // retour au détail
      },
      error: (error: Error) => {
        this.saving.set(false);
        this.error.set(error.message);
        this.notifications.show("Échec de l'enregistrement du projet", 'error');
      },
    });
  }

  onCancel(): void {
    void this.router.navigate(['/projects', this.id()]);
  }
}
