import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NotificationService } from '../../../../core/services/notification.service';
import { ProjectService } from '../../../../core/services/project.service';
import type { Project } from '../../../projects/models/project.model';

// Route /admin/projects (chargée en lazy loading) : tableau d'administration des projets.
@Component({
  imports: [CurrencyPipe, RouterLink],
  selector: 'app-admin-projects',
  template: `
    <section class="space-y-6">
      <a routerLink="/admin" class="text-sm font-semibold text-emerald-700 hover:underline">← Tableau de bord</a>
      <h1 class="text-3xl font-bold tracking-tight text-slate-950 dark:text-slate-100">Administration des projets</h1>

      <div class="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
        <table class="min-w-full text-left text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900">
            <tr>
              <th class="px-4 py-3">Projet</th><th class="px-4 py-3">Statut</th>
              <th class="px-4 py-3">Budget</th><th class="px-4 py-3">Tâches</th><th class="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            @for (project of projects(); track project.id) {
              <tr class="border-t border-slate-100 dark:border-slate-700">
                <td class="px-4 py-3 font-semibold">{{ project.name }}</td>
                <td class="px-4 py-3">{{ project.status }}</td>
                <td class="px-4 py-3">{{ project.budget | currency: 'TND' : 'symbol' : '1.0-0' }}</td>
                <td class="px-4 py-3">{{ project.tasks.length }}</td>
                <td class="space-x-2 px-4 py-3 text-right">
                  <a [routerLink]="['/projects', project.id, 'edit']" class="text-sky-700 hover:underline">Modifier</a>
                  <button type="button" class="text-red-700 hover:underline" (click)="remove(project)">Supprimer</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class AdminProjects {
  private readonly projectService = inject(ProjectService);
  private readonly notifications = inject(NotificationService);
  projects = toSignal(this.projectService.getProjects(), { initialValue: [] as Project[] });

  remove(project: Project): void {
    this.projectService.deleteProject(project.id);
    this.notifications.show('Projet supprimé', 'info');
  }
}
