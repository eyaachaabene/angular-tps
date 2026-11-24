import {
  CurrencyPipe,
  DatePipe,
  DecimalPipe,
  KeyValuePipe,
  NgClass,
  NgStyle,
  PercentPipe,
  SlicePipe,
  UpperCasePipe,
} from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { FavoritesService } from '../../../../core/services/favorites.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { HighlightDirective } from '../../../../shared/directives/highlight.directive';
import type { Project } from '../../models/project.model';
import type { TaskDelete, TaskEdit, TaskFilter, TaskPriority, TaskStatusChange } from '../../models/task.model';
import { TaskList } from '../task-list/task-list';

@Component({
  imports: [
    CurrencyPipe,
    DatePipe,
    DecimalPipe,
    HighlightDirective,
    KeyValuePipe,
    NgClass,
    NgStyle,
    PercentPipe,
    SlicePipe,
    TaskList,
    UpperCasePipe,
  ],
  standalone: true,
  selector: 'app-project-card',
  templateUrl: './project-card.html',
})
export class ProjectCard {
  protected readonly favorites = inject(FavoritesService);
  private readonly notifications = inject(NotificationService);
  project = input.required<Project>();
  taskFilter = input<TaskFilter>('Toutes');
  projectSelected = output<Project>();
  projectDelete = output<number>();
  taskStatusChange = output<TaskStatusChange>();
  taskDelete = output<TaskDelete>();
  taskEdit = output<TaskEdit>();
  taskAdd = output<number>();
  projectEdit = output<Project>();

  completedCount = computed(() => this.project().tasks.filter((task) => task.status === 'Terminé').length);
  visibleTasks = computed(() => {
    const filter = this.taskFilter();
    const tasks = this.project().tasks;
    return filter === 'Toutes' ? tasks : tasks.filter(task => task.status === filter);
  });
  completionRate = computed(() => {
    const taskCount = this.project().tasks.length;
    return taskCount > 0 ? this.completedCount() / taskCount : 0;
  });

  averageCost = computed(() => this.project().budget / this.project().tasks.length);

  counts = computed<Record<TaskPriority, number>>(() => {
    const counts: Record<TaskPriority, number> = { Basse: 0, Haute: 0, Moyenne: 0 };
    for (const task of this.project().tasks) {
      counts[task.priority] += 1;
    }
    return counts;
  });

  get barColor(): string {
    const rate = this.completionRate();
    if (rate < 0.34) {
      return '#ef4444';
    }
    if (rate <= 0.66) {
      return '#f59e0b';
    }
    return '#22c55e';
  }

  selectProject(): void {
    this.projectSelected.emit(this.project());
  }

  toggleFavorite(): void {
    this.favorites.toggle(this.project().id);
    this.notifications.show(
      this.favorites.isFavorite(this.project().id) ? 'Ajouté aux favoris' : 'Retiré des favoris',
      'success',
    );
  }
}
