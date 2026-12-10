import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

// Page 404 : affichée par la route joker `**`.
@Component({
  imports: [RouterLink],
  selector: 'app-not-found',
  template: `
    <section class="mx-auto max-w-md rounded-xl bg-white p-8 text-center shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700">
      <p class="text-5xl font-bold text-emerald-700">404</p>
      <h1 class="mt-3 text-xl font-bold text-slate-900 dark:text-slate-100">Page introuvable</h1>
      <p class="mt-2 text-sm text-slate-600 dark:text-slate-300">
        La page ou l'élément demandé n'existe pas (ou plus).
      </p>
      <a
        routerLink="/projects"
        class="mt-6 inline-flex rounded-md bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
      >← Retour aux projets</a>
    </section>
  `,
})
export class NotFound {}
