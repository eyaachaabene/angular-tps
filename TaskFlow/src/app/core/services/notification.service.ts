import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'info' | 'error';

export interface AppNotification {
  id: number;
  message: string;
  type: NotificationType;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private nextId = 1;
  private readonly _notifications = signal<AppNotification[]>([]);
  readonly notifications = this._notifications.asReadonly();

  show(message: string, type: NotificationType = 'info', duration = 3000): void {
    const id = this.nextId++;
    this._notifications.update((list) => [...list, { id, message, type }]);
    setTimeout(() => this.dismiss(id), duration);
  }

  dismiss(id: number): void {
    this._notifications.update((list) => list.filter((notification) => notification.id !== id));
  }
}
