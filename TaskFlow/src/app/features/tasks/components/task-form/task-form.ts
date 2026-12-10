import { NgClass } from '@angular/common';
import { Component, DestroyRef, effect, inject, input, OnInit, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserService } from '../../../../core/services/user.service';
import type { Status, Task, TaskInput, TaskPriority } from '../../../projects/models/task.model';
import type { User } from '../../../users/models/user.model';
import { doneNeedsDueDate, notBlank, notInPast } from '../../validators/task.validators';

type TaskField = 'title' | 'description' | 'priority' | 'status' | 'dueDate' | 'assigneeId';

@Component({
  imports: [ReactiveFormsModule, NgClass],
  standalone: true,
  selector: 'app-task-form',
  templateUrl: './task-form.html',
})
export class TaskForm implements OnInit {
  // Mode création : aucune tâche reçue. Mode modification : le parent passe la tâche à éditer.
  task = input<Task | undefined>();
  // Informations transmises par le parent : nom du projet concerné, enregistrement en cours, erreur.
  projectName = input<string | undefined>();
  saving = input(false);
  error = input<string | null>(null);
  // Les données validées remontent au parent.
  save = output<TaskInput>();
  cancel = output<void>();

  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly destroyRef = inject(DestroyRef);

  readonly priorities: TaskPriority[] = ['Haute', 'Moyenne', 'Basse'];
  readonly statuses: Status[] = ['En attente', 'En cours', 'Terminé'];

  // Liste des utilisateurs récupérée depuis UserService (pour le <select> "assigné").
  users = signal<User[]>([]);

  // Valeurs par défaut du formulaire (création, et réinitialisation après envoi).
  private readonly defaults = {
    title: '',
    description: '',
    priority: 'Moyenne' as TaskPriority,
    status: 'En attente' as Status,
    dueDate: '',
    assigneeId: null as number | null,
  };

  // REACTIVE FORM : le modèle est défini dans la classe avec FormBuilder.
  // Chaque champ = [valeur initiale, validateurs].
  form = this.fb.nonNullable.group(
    {
      title: [this.defaults.title, [Validators.required, Validators.minLength(3), notBlank]],
      description: [this.defaults.description, [Validators.maxLength(200)]],
      priority: [this.defaults.priority, [Validators.required]],
      status: [this.defaults.status, [Validators.required]],
      // notInPast tolère la date d'origine d'une tâche en cours de modification.
      dueDate: [this.defaults.dueDate, [Validators.required, notInPast(() => this.task()?.dueDate)]],
      assigneeId: [this.defaults.assigneeId as number | null], // facultatif : aucun validateur
    },
    // Validation de GROUPE : cohérence entre deux champs (statut ↔ échéance).
    { validators: [doneNeedsDueDate] },
  );

  constructor() {
    // Mode modification : patchValue() préremplit le formulaire avec la tâche reçue.
    // Mode création : on remet les valeurs par défaut.
    effect(() => {
      const task = this.task();
      untracked(() => {
        if (task) {
          this.form.patchValue({
            title: task.title,
            description: task.description ?? '',
            priority: task.priority,
            status: task.status,
            dueDate: task.dueDate ?? '',
            assigneeId: task.assigneeId ?? null,
          });
          this.form.markAsPristine();
          this.form.markAsUntouched();
        } else {
          this.form.reset(this.defaults);
        }
      });
    });
  }

  ngOnInit(): void {
    this.userService
      .getUsers()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((users) => this.users.set(users));
  }

  get isEditMode(): boolean {
    return this.task() !== undefined;
  }

  // Un champ est "en erreur visible" s'il est invalide ET que l'utilisateur l'a touché.
  showError(name: TaskField): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  // Un champ obligatoire est "visiblement valide" s'il a été touché et ne contient pas d'erreur.
  showValid(name: TaskField): boolean {
    const control = this.form.controls[name];
    return control.valid && (control.touched || control.dirty);
  }

  // Classes Tailwind de la bordure : rouge (invalide), verte (valide), neutre (intact).
  fieldClass(name: TaskField): string {
    if (this.showError(name)) {
      return 'border-red-500 focus:ring-red-500/20';
    }
    if (this.showValid(name)) {
      return 'border-emerald-500 focus:ring-emerald-500/20';
    }
    return 'border-slate-300 focus:border-emerald-700 focus:ring-emerald-700/20';
  }

  // Erreur de GROUPE affichée seulement si l'utilisateur a interagi avec le statut ou l'échéance.
  get showGroupError(): boolean {
    const { status, dueDate } = this.form.controls;
    return (
      !!this.form.errors?.['doneNeedsDueDate'] && (status.touched || status.dirty || dueDate.touched || dueDate.dirty)
    );
  }

  onSubmit(): void {
    // 1. Vérifier la validité (la soumission avec la touche Entrée contourne le bouton désactivé).
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched(); // fait apparaître toutes les erreurs
      return;
    }

    // 2. getRawValue() : valeurs de tous les contrôles (même désactivés).
    const raw = this.form.getRawValue();
    const value: TaskInput = {
      title: raw.title.trim(),
      description: raw.description.trim() || undefined,
      priority: raw.priority,
      status: raw.status,
      dueDate: raw.dueDate,
      // Un <select> avec [ngValue] renvoie déjà un nombre ; null = non assignée.
      assigneeId: raw.assigneeId ?? undefined,
    };
    console.log('TaskForm →', value);
    this.save.emit(value);
    // La réinitialisation se fait APRÈS la réussite de l'enregistrement : le parent appelle resetForm().
    // En cas d'échec, l'utilisateur ne perd pas sa saisie.
  }

  // Réinitialise le formulaire (appelé par le parent après un enregistrement réussi).
  resetForm(): void {
    this.form.reset(this.isEditMode ? this.valuesOf(this.task()!) : this.defaults);
  }

  private valuesOf(task: Task) {
    return {
      title: task.title,
      description: task.description ?? '',
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate ?? '',
      assigneeId: task.assigneeId ?? null,
    };
  }
}
