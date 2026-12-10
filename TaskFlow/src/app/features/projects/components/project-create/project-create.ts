import { Component, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { HasUnsavedChanges } from '../../../../core/guards/unsaved-changes.guard';
import { NotificationService } from '../../../../core/services/notification.service';
import { ProjectService } from '../../../../core/services/project.service';
import type { ProjectInput } from '../../models/project.model';
import { ProjectForm } from '../project-form/project-form';

// Route /projects/new : ProjectForm en mode création.
@Component({
  imports: [ProjectForm, RouterLink],
  selector: 'app-project-create',
  templateUrl: './project-create.html',
})
export class ProjectCreate implements HasUnsavedChanges {
  private readonly projectService = inject(ProjectService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly form = viewChild(ProjectForm);

  saving = signal(false);
  error = signal<string | null>(null);

  hasUnsavedChanges(): boolean {
    return this.form()?.hasUnsavedChanges() ?? false;
  }

  onSave(value: ProjectInput): void {
    this.saving.set(true);
    this.error.set(null);
    this.projectService.addProject(value).subscribe({
      next: () => {
        this.form()?.resetForm(); // formulaire "propre" : le guard de sortie ne demandera rien
        this.notifications.show('Projet ajouté avec succès', 'success');
        void this.router.navigate(['/projects']); // retour à la liste
      },
      error: (error: Error) => {
        this.saving.set(false);
        this.error.set(error.message);
        this.notifications.show("Échec de l'enregistrement du projet", 'error');
      },
    });
  }

  onCancel(): void {
    void this.router.navigate(['/projects']);
  }
}
