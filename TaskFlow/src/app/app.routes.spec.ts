import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding, withRouterConfig } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';

const projects = [
  { id: '1', name: 'Refonte du site', description: 'Description', status: 'En cours', startDate: '2026-09-01', budget: 1000,
    tasks: [{ id: 1, title: 'Maquettes', priority: 'Haute', status: 'En attente', dueDate: '2030-01-01' }] },
  { id: '2', name: 'Application mobile', description: 'Description', status: 'En attente', startDate: '2026-10-01', budget: 2000, tasks: [] },
];
const users = [{ id: '1', name: 'Amira Ben Salah', email: 'amira@taskflow.tn', role: 'Développeur', active: true }];

describe('Routes (TP7)', () => {
  let http: HttpTestingController;
  let router: Router;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding(), withRouterConfig({ paramsInheritanceStrategy: 'always' })),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create();
  });
  afterEach(() => vi.restoreAllMocks());

  // Répond aux requêtes HTTP en attente (projets / utilisateurs) pendant que la navigation se déroule.
  async function go(url: string): Promise<void> {
    const navigation = harness.navigateByUrl(url);
    for (let i = 0; i < 6; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      for (const req of http.match(() => true)) {
        if (req.request.method !== 'GET') {
          req.flush({});
        } else {
          const url = req.request.url;
          req.flush(url.endsWith('/projects') ? projects : /\/users\/\d+$/.test(url) ? users[0] : users);
        }
      }
      harness.detectChanges();
    }
    await navigation;
    harness.detectChanges();
  }
  const text = () => (harness.routeNativeElement as HTMLElement).textContent ?? '';
  // routeNativeElement = l'élément du composant routé lui-même : on le teste aussi, pas seulement ses descendants.
  const el = (selector: string) => {
    const root = harness.routeNativeElement as HTMLElement;
    return root.matches(selector) ? root : root.querySelector(selector);
  };

  it('/ redirige vers /projects', async () => {
    await go('/');
    expect(router.url).toBe('/projects');
    expect(text()).toContain('Mes projets');
  });

  it('routes de base : /users, /favorites', async () => {
    await go('/users');
    expect(el('app-user-list')).not.toBeNull();
    await go('/favorites');
    expect(el('app-favorites-page')).not.toBeNull();
  });

  it('projects/new est déclarée avant projects/:id : "new" n\'est pas pris pour un id', async () => {
    await go('/projects/new');
    expect(el('app-project-create')).not.toBeNull();
    expect(el('app-project-details')).toBeNull();
  });

  it('projects/:id : le resolver fournit le projet, ProjectDetails le reçoit en input()', async () => {
    await go('/projects/1');
    expect(el('app-project-details h1')?.textContent).toContain('Refonte du site');
  });

  it('projects/:id inconnu : le resolver redirige vers la page 404', async () => {
    await go('/projects/99');
    expect(router.url).toBe('/404');
    expect(text()).toContain('Page introuvable');
  });

  it('URL inconnue : route ** → NotFound avec lien de retour', async () => {
    await go('/n-importe-quoi');
    expect(text()).toContain('Page introuvable');
    expect(el('app-not-found a')?.getAttribute('href')).toBe('/projects');
  });

  it('routes enfants : les formulaires de tâche s\'affichent SOUS le détail, avec l\'id hérité', async () => {
    await go('/projects/1/tasks/new');
    expect(el('app-project-details app-task-create app-task-form')).not.toBeNull();
    expect(text()).toContain('Projet : Refonte du site'); // :id reçu par TaskCreate (paramsInheritanceStrategy: 'always')
    await go('/projects/1/tasks/1/edit');
    expect((el('app-task-edit #task-title') as HTMLInputElement).value).toBe('Maquettes');
  });

  it('projects/:id/edit : charge le projet correspondant à l\'id de l\'URL', async () => {
    await go('/projects/2/edit');
    expect((el('#project-name') as HTMLInputElement).value).toBe('Application mobile');
  });

  it('users/:id : profil, et le contenu suit l\'id', async () => {
    await go('/users/1');
    expect(el('app-user-details h1')?.textContent).toContain('Amira');
  });

  it('query param ?q= reçu dans input() : la liste est filtrée', async () => {
    await go('/projects?q=mobile');
    expect(harness.routeNativeElement?.querySelectorAll('app-project-card').length).toBe(1);
    expect(text()).toContain('1 projet(s)');
  });

  it('adminGuard : non administrateur → redirigé vers /projects ; administrateur → /admin (lazy)', async () => {
    await go('/admin');
    expect(router.url).toBe('/projects');
    TestBed.inject(AuthService).isAdmin.set(true);
    await go('/admin');
    expect(router.url).toBe('/admin');
    expect(el('app-admin-dashboard')).not.toBeNull();
    await go('/admin/projects');
    expect(el('app-admin-projects')).not.toBeNull();
    await go('/admin/users');
    expect(el('app-admin-users')).not.toBeNull();
  });

  it('unsavedChangesGuard : confirmation demandée si le formulaire a été modifié', async () => {
    await go('/projects/new');
    const input = el('#project-name') as HTMLInputElement;
    input.value = 'Brouillon';
    input.dispatchEvent(new Event('input'));
    harness.detectChanges();

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await go('/users');
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(router.url).toBe('/projects/new'); // refusé : on reste

    confirmSpy.mockReturnValue(true);
    await go('/users');
    expect(router.url).toBe('/users'); // accepté : on part
  });

  it('unsavedChangesGuard : formulaire intact → aucune confirmation', async () => {
    await go('/projects/new');
    const confirmSpy = vi.spyOn(window, 'confirm');
    await go('/users');
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(router.url).toBe('/users');
  });

  it('runGuardsAndResolvers: always : le projet est rechargé après une modification (statut)', async () => {
    await go('/projects/1');
    expect(text()).toContain('0 / 1');
    const details = harness.routeDebugElement!.componentInstance as { onTaskStatusChange(c: unknown): void };
    details.onTaskStatusChange({ projectId: 1, taskId: 1, newStatus: 'Terminé' });
    for (let i = 0; i < 4; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      harness.detectChanges();
    }
    expect(text()).toContain('1 / 1'); // le resolver s'est ré-exécuté sur la même URL
  });
});
