import { Component, computed, DestroyRef, effect, inject, input, linkedSignal, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgClass } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import type { Project } from '../../models/project.model';
import type { TaskDelete, TaskFilter, TaskStatusChange } from '../../models/task.model';
import { ProjectService } from '../../../../core/services/project.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { RecentProjectsService } from '../../../../core/services/recent-projects.service';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';
import { ProjectCard } from '../project-card/project-card';

@Component({
  imports: [EmptyState, FormsModule, NgClass, ProjectCard, RouterLink],
  standalone: true,
  selector: 'app-project-list',
  templateUrl: './project-list.html',
})
export class ProjectList implements OnInit {
  readonly projectService = inject(ProjectService);
  private readonly notifications = inject(NotificationService);
  private readonly recentProjects = inject(RecentProjectsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly projectErrorEffect = effect(() => {
    const message = this.projectService.error();
    if (message) {
      this.notifications.show(message, 'error');
    }
  });

  projects = signal<Project[]>([]);
  // TP7 : la recherche vit dans l'URL (?q=site). Le query param arrive dans l'input q()
  // (withComponentInputBinding) ; searchTerm en dérive et se resynchronise si l'URL change (retour arrière, rechargement).
  q = input<string | undefined>();
  searchTerm = linkedSignal(() => this.q() ?? '');
  taskFilter = signal<TaskFilter>('Toutes');
  filters: TaskFilter[] = ['Toutes', 'En cours', 'Terminé'];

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

  // Chaque frappe met à jour le query param ?q= (replaceUrl : l'historique n'est pas pollué).
  onSearch(term: string): void {
    this.searchTerm.set(term);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: term || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  onProjectDelete(id: number): void {
    this.projectService.deleteProject(id);
    this.notifications.show('Projet supprimé', 'info');
  }
}
