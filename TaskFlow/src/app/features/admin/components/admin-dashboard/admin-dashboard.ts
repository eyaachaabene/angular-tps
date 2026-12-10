import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ProjectService } from '../../../../core/services/project.service';
import { UserService } from '../../../../core/services/user.service';
import type { Project } from '../../../projects/models/project.model';
import type { User } from '../../../users/models/user.model';

// Route /admin (chargée en lazy loading).
@Component({
  imports: [RouterLink],
  selector: 'app-admin-dashboard',
  template: `
    <section class="space-y-6">
      <header>
        <p class="text-sm font-bold uppercase tracking-widest text-emerald-700">Administration</p>
        <h1 class="mt-1 text-3xl font-bold tracking-tight text-slate-950 dark:text-slate-100">Tableau de bord</h1>
      </header>

      <dl class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div class="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
          <dt class="text-xs text-slate-500">Projets</dt>
          <dd class="mt-1 text-3xl font-bold" data-testid="admin-projects-count">{{ projects().length }}</dd>
        </div>
        <div class="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
          <dt class="text-xs text-slate-500">Tâches</dt>
          <dd class="mt-1 text-3xl font-bold">{{ taskCount() }}</dd>
        </div>
        <div class="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
          <dt class="text-xs text-slate-500">Utilisateurs</dt>
          <dd class="mt-1 text-3xl font-bold">{{ users().length }}</dd>
        </div>
      </dl>

      <div class="flex flex-wrap gap-3">
        <a routerLink="/admin/projects" class="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Administrer les projets</a>
        <a routerLink="/admin/users" class="rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Administrer les utilisateurs</a>
      </div>
    </section>
  `,
})
export class AdminDashboard {
  projects = toSignal(inject(ProjectService).getProjects(), { initialValue: [] as Project[] });
  users = toSignal(inject(UserService).getUsers(), { initialValue: [] as User[] });
  taskCount = computed(() => this.projects().reduce((total, project) => total + project.tasks.length, 0));
}
