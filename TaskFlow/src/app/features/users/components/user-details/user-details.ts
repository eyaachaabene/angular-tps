import { NgStyle } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { ProjectService } from '../../../../core/services/project.service';
import { UserService } from '../../../../core/services/user.service';
import { NotFound } from '../../../../shared/components/not-found/not-found';
import { InitialsPipe } from '../../../../shared/pipes/initials.pipe';
import type { Project } from '../../../projects/models/project.model';
import type { UserRole } from '../../models/user.model';
import { UserProjectGroup } from '../user-project-group/user-project-group';

// Route /users/:id : profil d'un utilisateur.
@Component({
  imports: [InitialsPipe, NgStyle, NotFound, RouterLink, UserProjectGroup],
  selector: 'app-user-details',
  templateUrl: './user-details.html',
})
export class UserDetails {
  // :id de l'URL, reçu dans un input() grâce à withComponentInputBinding().
  id = input.required<string>();

  private readonly userService = inject(UserService);
  private readonly projects = toSignal(inject(ProjectService).getProjects(), { initialValue: [] as Project[] });

  roleColors: Record<UserRole, string> = {
    'Développeur': '#2563eb',
    'Designer': '#9333ea',
    'Chef de projet': '#059669',
    'Testeur': '#d97706',
  };

  // Chaque fois que l'id change, switchMap annule la requête précédente et en lance une nouvelle :
  // le composant est réutilisé par le routeur (/users/1 → /users/2), son contenu se met donc à jour.
  private readonly state = toSignal(
    toObservable(this.id).pipe(
      switchMap((id) =>
        this.userService.getUserById(Number(id)).pipe(
          map((user) => ({ loading: false, user: user && user.name ? user : undefined })),
          startWith({ loading: true, user: undefined }),
          catchError(() => of({ loading: false, user: undefined })),
        ),
      ),
    ),
    { initialValue: { loading: true, user: undefined } },
  );

  user = computed(() => this.state().user);
  loading = computed(() => this.state().loading);

  groups = computed(() =>
    this.projects()
      .map((project) => ({
        project,
        tasks: project.tasks.filter((task) => task.assigneeId === this.user()?.id),
      }))
      .filter((group) => group.tasks.length > 0),
  );

  taskCount = computed(() => this.groups().reduce((total, group) => total + group.tasks.length, 0));
  doneCount = computed(() =>
    this.groups().reduce((total, group) => total + group.tasks.filter((task) => task.status === 'Terminé').length, 0),
  );

  // Liens "précédent / suivant" : même route, id différent → démontre la réutilisation du composant.
  previousId = computed(() => (Number(this.id()) > 1 ? Number(this.id()) - 1 : null));
  nextId = computed(() => Number(this.id()) + 1);
}
