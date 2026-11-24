import { Injectable, signal } from '@angular/core';

export interface RecentProject {
  id: number;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class RecentProjectsService {
  private readonly _recent = signal<RecentProject[]>([]);
  readonly recent = this._recent.asReadonly();

  add(project: RecentProject): void {
    this._recent.update((list) =>
      [{ id: project.id, name: project.name }, ...list.filter((item) => item.id !== project.id)].slice(0, 5),
    );
  }
}
