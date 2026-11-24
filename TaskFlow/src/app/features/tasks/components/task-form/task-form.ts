import { NgClass } from '@angular/common';
import { Component, DestroyRef, effect, inject, input, OnInit, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { UserService } from '../../../../core/services/user.service';
import type { Status, Task, TaskInput, TaskPriority } from '../../../projects/models/task.model';
import type { User } from '../../../users/models/user.model';

@Component({
  imports: [ReactiveFormsModule, NgClass],
  standalone: true,
  selector: 'app-task-form',
  templateUrl: './task-form.html',
})
export class TaskForm implements OnInit {
  // Mode création : aucune tâche reçue. Mode modification : le parent passe la tâche à éditer.
  task = input<Task | undefined>();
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
  form = this.fb.nonNullable.group({
    title: [this.defaults.title, [Validators.required, Validators.minLength(3)]],
    description: [this.defaults.description, [Validators.maxLength(200)]],
    priority: [this.defaults.priority, [Validators.required]],
    status: [this.defaults.status, [Validators.required]],
    dueDate: [this.defaults.dueDate, [Validators.required]],
    assigneeId: [this.defaults.assigneeId as number | null], // facultatif : aucun validateur
  });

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
  showError(name: 'title' | 'description' | 'priority' | 'status' | 'dueDate' | 'assigneeId'): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || control.dirty);
  }

  onSubmit(): void {
    // 1. Vérifier la validité.
    if (this.form.invalid) {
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

    // 3. Réinitialiser après succès (en modification, le parent referme le formulaire).
    if (!this.isEditMode) {
      this.form.reset(this.defaults);
    }
  }
}
