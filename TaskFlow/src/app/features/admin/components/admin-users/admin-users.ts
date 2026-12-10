import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ProjectService } from '../../../../core/services/project.service';
import { UserService } from '../../../../core/services/user.service';
import type { Project } from '../../../projects/models/project.model';
import type { User } from '../../../users/models/user.model';

// Route /admin/users (chargée en lazy loading) : tableau d'administration des utilisateurs.
@Component({
  imports: [RouterLink],
  selector: 'app-admin-users',
  template: `
    <section class="space-y-6">
      <a routerLink="/admin" class="text-sm font-semibold text-emerald-700 hover:underline">← Tableau de bord</a>
      <h1 class="text-3xl font-bold tracking-tight text-slate-950 dark:text-slate-100">Administration des utilisateurs</h1>

      <div class="overflow-x-auto rounded-xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700">
        <table class="min-w-full text-left text-sm">
          <thead class="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900">
            <tr>
              <th class="px-4 py-3">Nom</th><th class="px-4 py-3">E-mail</th><th class="px-4 py-3">Rôle</th>
              <th class="px-4 py-3">Statut</th><th class="px-4 py-3">Tâches</th>
            </tr>
          </thead>
          <tbody>
            @for (user of users(); track user.id) {
              <tr class="border-t border-slate-100 dark:border-slate-700">
                <td class="px-4 py-3 font-semibold"><a [routerLink]="['/users', user.id]" class="hover:underline">{{ user.name }}</a></td>
                <td class="px-4 py-3">{{ user.email }}</td>
                <td class="px-4 py-3">{{ user.role }}</td>
                <td class="px-4 py-3">{{ user.active ? 'Actif' : 'Inactif' }}</td>
                <td class="px-4 py-3">{{ assignedCount(user) }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
})
export class AdminUsers {
  users = toSignal(inject(UserService).getUsers(), { initialValue: [] as User[] });
  private readonly projects = toSignal(inject(ProjectService).getProjects(), { initialValue: [] as Project[] });

  assignedCount(user: User): number {
    return this.projects().reduce(
      (total, project) => total + project.tasks.filter((task) => task.assigneeId === user.id).length,
      0,
    );
  }
}
