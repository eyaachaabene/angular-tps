import { Routes } from '@angular/router';
import { AdminDashboard } from './components/admin-dashboard/admin-dashboard';
import { AdminProjects } from './components/admin-projects/admin-projects';
import { AdminUsers } from './components/admin-users/admin-users';

// Routes enfants de /admin. Ce fichier est chargé À LA DEMANDE (lazy loading) :
// le code de features/admin/ n'est téléchargé que lors de la première visite de /admin.
export const ADMIN_ROUTES: Routes = [
  { path: '', component: AdminDashboard },
  { path: 'projects', component: AdminProjects },
  { path: 'users', component: AdminUsers },
];
