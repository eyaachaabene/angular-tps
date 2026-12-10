import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';
import { FavoritesPage } from './features/favorites/components/favorites-page/favorites-page';
import { ProjectCreate } from './features/projects/components/project-create/project-create';
import { ProjectDetails } from './features/projects/components/project-details/project-details';
import { ProjectEdit } from './features/projects/components/project-edit/project-edit';
import { ProjectList } from './features/projects/components/project-list/project-list';
import { TaskCreate } from './features/projects/components/task-create/task-create';
import { TaskEdit } from './features/projects/components/task-edit/task-edit';
import { projectResolver } from './features/projects/resolvers/project.resolver';
import { UserDetails } from './features/users/components/user-details/user-details';
import { UserList } from './features/users/components/user-list/user-list';
import { NotFound } from './shared/components/not-found/not-found';

// Le routeur prend la PREMIÈRE route qui correspond : l'ordre compte.
export const routes: Routes = [
  // Partie 1
  { path: '', pathMatch: 'full', redirectTo: 'projects' },
  { path: 'projects', component: ProjectList },
  // 'projects/new' AVANT 'projects/:id', sinon "new" serait pris pour un id.
  { path: 'projects/new', component: ProjectCreate, canDeactivate: [unsavedChangesGuard] },
  { path: 'users', component: UserList },
  { path: 'favorites', component: FavoritesPage },

  // Partie 2 : routes dynamiques
  {
    path: 'projects/:id',
    component: ProjectDetails,
    // Partie 6 : le resolver charge le projet AVANT l'affichage (→ input `project`) ;
    // 'always' relance guards et resolvers à chaque navigation (ex. retour d'un formulaire de tâche).
    resolve: { project: projectResolver },
    runGuardsAndResolvers: 'always',
    // Partie 3 : routes enfants, affichées dans le <router-outlet /> de ProjectDetails.
    children: [
      { path: 'tasks/new', component: TaskCreate },
      { path: 'tasks/:taskId/edit', component: TaskEdit },
    ],
  },
  { path: 'projects/:id/edit', component: ProjectEdit, canDeactivate: [unsavedChangesGuard] },
  { path: 'users/:id', component: UserDetails },

  // Partie 5 : lazy loading. Partie 6 : protégé par adminGuard.
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },

  // Partie 4 : route joker, TOUJOURS en dernier.
  { path: '**', component: NotFound },
];
