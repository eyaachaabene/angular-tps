import { NgClass } from '@angular/common';
import { Component, inject } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  imports: [NgClass],
  standalone: true,
  selector: 'app-notification-toast',
  templateUrl: './notification-toast.html',
})
export class NotificationToast {
  readonly notifications = inject(NotificationService);
}
