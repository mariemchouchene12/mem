import { ChangeDetectorRef, Component } from '@angular/core';
import { AppNotification } from '../../models/notifications.model';
import { interval, Subscription, switchMap } from 'rxjs';
import { NotificationService } from '../../services/notification-service';
import { AuthService } from '../../services/auth.service';
import { ServiceNotification } from '../../services/service-notification';
import { CommonModule } from '@angular/common';
import { NotifService } from '../../services/notif-service';
import { Sidebar } from '../sidebar/sidebar';

@Component({
  selector: 'app-notifications',
  imports: [CommonModule],
  templateUrl: './notifications.html',
  styleUrl: './notifications.css',
})
export class Notifications {
 notifications: AppNotification[] = [];
  unreadCount: number = 0;
  showPanel: boolean = false;
  userId!: number;
  private pollSub!: Subscription;

  constructor(
    private notifService: NotifService,
    private authService: AuthService,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.authService.getCurrentUser().subscribe({
      next: user => {
        this.userId = user.id;
        this.load();

        // ✅ polling toutes les 30s avec countNonLues
        this.pollSub = interval(30000).pipe(
          switchMap(() => this.notifService.countNonLues(this.userId))
        ).subscribe({
          next: res => {
            this.unreadCount = res.count;
            this.cd.detectChanges();
          },
          error: err => console.error('polling error:', err)
        });
      },
      error: err => console.error('getCurrentUser error:', err)
    });
  }

  ngOnDestroy() {
    this.pollSub?.unsubscribe();
  }

  load() {
    // ✅ getByUser retourne Notification[] du navigateur, on cast en any[]
    this.notifService.getByUser(this.userId).subscribe({
      next: (data: any[]) => {
        this.notifications = data.map((n: any): AppNotification => ({
          id: n.id,
          message: n.message,
          lu: n.lu ?? false,
          createdAt: n.createdAt,
          user: n.user
        }));
        this.unreadCount = this.notifications.filter(n => !n.lu).length;
        this.cd.detectChanges();
      },
      error: err => console.error('load error:', err)
    });
  }

  togglePanel() {
    this.showPanel = !this.showPanel;
    if (this.showPanel) this.load();
  }

  marquerLue(notif: AppNotification) {
    if (notif.lu) return;
    // ✅ marquerLue du NotifService
    this.notifService.marquerLue(notif.id).subscribe({
      next: () => {
        notif.lu = true;
        this.unreadCount = Math.max(0, this.unreadCount - 1);
        this.cd.detectChanges();
      },
      error: err => console.error('marquerLue error:', err)
    });
  }

  marquerToutesLues() {
    // ✅ marquerToutesLues du NotifService
    this.notifService.marquerToutesLues(this.userId).subscribe({
      next: () => {
        this.notifications.forEach(n => n.lu = true);
        this.unreadCount = 0;
        this.cd.detectChanges();
      },
      error: err => console.error('marquerToutesLues error:', err)
    });
  }
}
