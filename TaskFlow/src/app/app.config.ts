import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withRouterConfig } from '@angular/router';
import { routes } from './app.routes';

registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'fr' },
    provideRouter(
      routes,
      // Paramètres de route et query params → input() des composants.
      withComponentInputBinding(),
      // Les routes enfants reçoivent aussi les paramètres (:id) des routes parentes.
      withRouterConfig({ paramsInheritanceStrategy: 'always' }),
    ),
    provideHttpClient()
  ]
};
