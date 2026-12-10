import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { FavoritesService } from '../../../../core/services/favorites.service';
import { ProjectService } from '../../../../core/services/project.service';
import { ProjectCard } from '../../../projects/components/project-card/project-card';
import type { Project } from '../../../projects/models/project.model';
import { EmptyState } from '../../../../shared/components/empty-state/empty-state';

// Route /favorites : les projets mis en favoris (FavoritesService, TP5).
@Component({
  imports: [EmptyState, ProjectCard, RouterLink],
  selector: 'app-favorites-page',
  template: `
    <section class="space-y-6">
      <header>
        <h1 class="text-3xl font-bold tracking-tight text-slate-950 dark:text-slate-100">Mes favoris</h1>
        <p class="mt-2 text-sm text-slate-600 dark:text-slate-300">{{ favoriteProjects().length }} projet(s) en favoris.</p>
      </header>

      @if (favoriteProjects().length === 0) {
        <app-empty-state message="Aucun favori pour le moment" />
        <a routerLink="/projects" class="text-sm font-semibold text-emerald-700 hover:underline">Parcourir les projets</a>
      } @else {
        <div class="grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
          @for (project of favoriteProjects(); track project.id) {
            <app-project-card [project]="project" />
          }
        </div>
      }
    </section>
  `,
})
export class FavoritesPage {
  private readonly favorites = inject(FavoritesService);
  private readonly projects = toSignal(inject(ProjectService).getProjects(), { initialValue: [] as Project[] });

  // isFavorite() lit un signal : le computed se met à jour quand on ajoute/retire un favori.
  favoriteProjects = computed(() => this.projects().filter((project) => this.favorites.isFavorite(project.id)));
}
