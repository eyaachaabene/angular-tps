import { Component, inject, signal } from '@angular/core';
import { FavoritesService } from './core/services/favorites.service';
import { RecentProjectsService } from './core/services/recent-projects.service';
import { ThemeService } from './core/services/theme.service';
import { ProjectList } from './features/projects/components/project-list/project-list';
import { UserList } from './features/users/components/user-list/user-list';
import { NotificationToast } from './shared/components/notification-toast/notification-toast';
import { ViewToggle, type ViewMode } from './shared/components/view-toggle/view-toggle';

@Component({
  imports: [NotificationToast, ProjectList, UserList, ViewToggle],
  selector: 'app-root',
  templateUrl: './app.html',
})
export class App {
  readonly favorites = inject(FavoritesService);
  readonly recent = inject(RecentProjectsService);
  readonly theme = inject(ThemeService);
  view = signal<ViewMode>('tasks');

  setView(view: ViewMode): void {
    this.view.set(view);
  }
}
