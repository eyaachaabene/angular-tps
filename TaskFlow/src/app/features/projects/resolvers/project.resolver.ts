import { inject } from '@angular/core';
import { RedirectCommand, ResolveFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { ProjectService } from '../../../core/services/project.service';
import type { Project } from '../models/project.model';

// Resolver : exécuté AVANT l'affichage de /projects/:id.
// Il charge le projet ; si l'id n'existe pas, la navigation est redirigée vers la page 404.
export const projectResolver: ResolveFn<Project> = (route) => {
  const router = inject(Router);
  const id = Number(route.paramMap.get('id'));
  return inject(ProjectService)
    .getProject(id)
    .pipe(map((project) => project ?? new RedirectCommand(router.parseUrl('/404'))));
};
