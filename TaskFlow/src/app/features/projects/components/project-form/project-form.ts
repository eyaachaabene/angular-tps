import { NgClass } from '@angular/common';
import { Component, effect, input, output, untracked, viewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import type { Project, ProjectInput } from '../../models/project.model';
import type { Status } from '../../models/task.model';

// Objet synchronisé avec les champs du formulaire grâce à [(ngModel)].
// '' et null = "pas encore saisi" (le validateur `required` les refuse).
interface ProjectModel {
  name: string;
  description: string;
  status: Status | '';
  startDate: string;
  budget: number | null;
}

@Component({
  imports: [FormsModule, NgClass],
  standalone: true,
  selector: 'app-project-form',
  templateUrl: './project-form.html',
})
export class ProjectForm {
  // Mode création : aucun projet reçu. Mode modification : le parent passe le projet à éditer.
  project = input<Project | undefined>();
  // Les données validées remontent au parent (le formulaire n'enregistre rien lui-même).
  // Enregistrement en cours / erreur du serveur : fournis par le parent (TP6 Partie 6).
  saving = input(false);
  error = input<string | null>(null);
  save = output<ProjectInput>();
  cancel = output<void>();

  readonly statuses: Status[] = ['En attente', 'En cours', 'Terminé'];

  model: ProjectModel = this.buildModel(undefined);

  // Référence à la directive ngForm créée par le template (pour appeler resetForm()).
  private readonly ngForm = viewChild(NgForm);

  constructor() {
    // Dès que le parent change de projet (ou repasse en création), on préremplit les champs.
    effect(() => {
      const project = this.project();
      untracked(() => this.applyModel(this.buildModel(project)));
    });
  }

  get isEditMode(): boolean {
    return this.project() !== undefined;
  }

  onSubmit(form: NgForm): void {
    // 1. Vérifier que le formulaire est valide avant de poursuivre.
    if (form.invalid || this.saving()) {
      form.form.markAllAsTouched(); // fait apparaître tous les messages d'erreur
      return;
    }

    // 2. Afficher les données saisies dans la console, puis les transmettre au parent.
    const value: ProjectInput = {
      name: this.model.name.trim(),
      description: this.model.description.trim(),
      status: this.model.status as Status,
      startDate: this.model.startDate,
      budget: Number(this.model.budget),
    };
    console.log('ProjectForm →', value);
    this.save.emit(value);

    // 3. La réinitialisation est faite par le parent via resetForm() APRÈS la réussite de l'enregistrement
    //    (en cas d'échec, la saisie de l'utilisateur est conservée).
  }

  // TP7 : utilisé par unsavedChangesGuard — vrai si l'utilisateur a modifié un champ sans enregistrer.
  hasUnsavedChanges(): boolean {
    return this.ngForm()?.dirty ?? false;
  }

  // Réinitialise le formulaire (appelé par le parent après un enregistrement réussi).
  resetForm(): void {
    this.applyModel(this.buildModel(this.project()));
  }

  // Classes de bordure : rouge (invalide), verte (valide), neutre (intact).
  fieldClass(c: { invalid: boolean | null; valid: boolean | null; touched: boolean | null; dirty: boolean | null }): string {
    if (c.invalid && (c.touched || c.dirty)) {
      return 'border-red-500 focus:ring-red-500/20';
    }
    if (c.valid && (c.touched || c.dirty)) {
      return 'border-emerald-500 focus:ring-emerald-500/20';
    }
    return 'border-slate-300 focus:border-emerald-700 focus:ring-emerald-700/20';
  }

  private applyModel(model: ProjectModel): void {
    this.model = model;
    this.ngForm()?.resetForm(this.toFormValue(model));
  }

  private toFormValue(model: ProjectModel) {
    return {
      general: {
        name: model.name,
        description: model.description,
        status: model.status,
        startDate: model.startDate,
      },
      finance: { budget: model.budget },
    };
  }

  private buildModel(project: Project | undefined): ProjectModel {
    return project
      ? {
          name: project.name,
          description: project.description,
          status: project.status,
          startDate: project.startDate,
          budget: project.budget,
        }
      : { name: '', description: '', status: '', startDate: '', budget: null };
  }
}
