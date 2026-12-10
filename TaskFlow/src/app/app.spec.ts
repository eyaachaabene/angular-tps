import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding, withRouterConfig } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';

const projects = [{ id: '1', name: 'Refonte', description: 'd', status: 'En cours', startDate: '2026-09-01', budget: 100, tasks: [] }];

describe('App (barre de navigation + événements du routeur)', () => {
  let http: HttpTestingController;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes, withComponentInputBinding(), withRouterConfig({ paramsInheritanceStrategy: 'always' })),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => vi.restoreAllMocks());

  const flush = () => {
    for (const req of http.match(() => true)) {
      req.flush(req.request.url.endsWith('/projects') ? projects : []);
    }
  };
  const settle = async (fixture: { detectChanges(): void }) => {
    for (let i = 0; i < 5; i++) {
      await new Promise((resolve) => setTimeout(resolve, 0));
      flush();
      fixture.detectChanges();
    }
  };

  it('affiche la navbar avec les liens Projets, Utilisateurs, Favoris (compteur) et Admin', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const links = Array.from(fixture.nativeElement.querySelectorAll('header nav a')).map((a) => (a as HTMLElement).textContent?.trim());
    expect(links).toEqual(['Projets', 'Utilisateurs', 'Favoris (0)', 'Admin']);
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
  });

  it('redirige / vers /projects et affiche la liste dans le router-outlet', async () => {
    const fixture = TestBed.createComponent(App);
    const navigation = router.navigateByUrl('/');
    await settle(fixture);
    await navigation;
    expect(router.url).toBe('/projects');
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Mes projets');
  });

  it('indicateur de chargement : visible entre NavigationStart et NavigationEnd, console = URL finale', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid=nav-loading]')).toBeNull();

    const navigation = router.navigateByUrl('/');
    await Promise.resolve();
    fixture.detectChanges();
    expect(fixture.componentInstance.navigating()).toBe(true);
    expect(fixture.nativeElement.querySelector('[data-testid=nav-loading]')).not.toBeNull();

    await settle(fixture);
    await navigation;
    fixture.detectChanges();
    expect(fixture.componentInstance.navigating()).toBe(false);
    expect(fixture.nativeElement.querySelector('[data-testid=nav-loading]')).toBeNull();
    expect(log).toHaveBeenCalledWith('Navigation réussie →', '/projects'); // URL après redirection
  });

  it('indicateur masqué aussi sur NavigationCancel (guard qui refuse)', async () => {
    const fixture = TestBed.createComponent(App);
    const navigation = router.navigateByUrl('/admin'); // non admin → guard → redirection
    await settle(fixture);
    await navigation;
    fixture.detectChanges();
    expect(router.url).toBe('/projects');
    expect(fixture.componentInstance.navigating()).toBe(false);
  });

  it('bouton Administrateur : bascule le signal du AuthService', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('[data-testid=toggle-admin]') as HTMLButtonElement;
    expect(button.textContent).toContain('non');
    button.click();
    fixture.detectChanges();
    expect(TestBed.inject(AuthService).isAdmin()).toBe(true);
    expect(button.textContent).toContain('oui');
  });
});
