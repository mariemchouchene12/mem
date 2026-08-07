import { ChangeDetectorRef, Component, HostListener } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { filter, Subject, takeUntil } from 'rxjs';
import { ChangeRequestService } from '../../services/change-request-service';
import { NotificationService } from '../../services/notification-service';
import { NotificationRealtime } from '../../services/notification-realtime';
import { NotificationApi } from '../../services/notification-api';
import { Notifications } from '../notifications/notifications';

@Component({
  selector: 'app-sidebar',
  imports: [RouterModule, CommonModule , Notifications],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  pendingCRCount = 0;
  notifTacheCount = 0;
  isSlideOut = false;
  private destroy$ = new Subject<void>();
    showPanel: boolean = false;
    

  constructor(
    public authService: AuthService,
    private crService: ChangeRequestService,
    public router: Router,
    private cdr: ChangeDetectorRef,
    private notifRealtime: NotificationRealtime,
    private notifApi: NotificationApi,
    private crNotif: NotificationService
  ) {}

  ngOnInit(): void {
    this.loadPendingCount();
    this.loadNotifTacheCount();

    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd), takeUntil(this.destroy$))
      .subscribe((e: any) => {
        this.loadPendingCount();

        if (e.url?.includes('/aiChat')) {
          this.resetNotifCount();
        } else {
          this.loadNotifTacheCount();
        }
      });

    this.crNotif.refresh$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadPendingCount());

    this.notifRealtime.notifications$
      .pipe(takeUntil(this.destroy$))
      .subscribe((notif) => {
        if (this.router.url?.includes('/aiChat')) return;
        if (notif.type === 'TACHE' || notif.type === 'MENTION') {
          this.notifTacheCount++;
          this.cdr.detectChanges();
        }
      });
  }

  resetNotifCount(): void {
    const userId = this.authService.getUserId();
    if (!userId) return;
    this.notifTacheCount = 0;
    this.notifRealtime.resetCount();
    this.cdr.detectChanges();
    this.notifApi.markAllRead(userId).subscribe();
  }

  loadPendingCount(): void {
    if (!this.authService.isAdmin() && !this.authService.isPlanificateur()) return;

    this.crService.getAll().subscribe({
      next: (data) => {
        this.pendingCRCount = data.filter((cr: any) => cr.status === 'EN_ATTENTE').length;
        this.cdr.detectChanges();
      },
      error: () => {
        this.pendingCRCount = 0;
        this.cdr.detectChanges();
      }
    });
  }

  loadNotifTacheCount(): void {
    const userId = this.authService.getUserId();
    if (!userId) return;
    this.notifApi.getAll(userId).subscribe({
      next: (notifs) => {
        this.notifTacheCount = notifs.filter(
          n => (n.type === 'TACHE' || n.type === 'MENTION') && !n.lu
        ).length;
        this.cdr.detectChanges();
      }
    });
  }

  toggleSideOut(): void {
    this.isSlideOut = !this.isSlideOut;
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        localStorage.removeItem('access_token');
        this.router.navigate(['/login']);
      },
      error: () => {
        localStorage.removeItem('access_token');
        this.router.navigate(['/login']);
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  @HostListener('document:click', ['$event'])
onDocumentClick(event: MouseEvent) {
  const target = event.target as HTMLElement;
  if (!target.closest('.notif-wrapper')) {
    this.showPanel = false;
    this.cdr.detectChanges();
  }
}
}