import { ChangeDetectorRef, Component } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { filter, Subject, takeUntil } from 'rxjs';
import { ChangeRequestService } from '../../services/change-request-service';
import { NotificationService } from '../../services/notification-service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterModule, CommonModule ],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  pendingCRCount = 0;
  isSlideOut = false;
  private destroy$ = new Subject<void>();

  constructor(
    public authService: AuthService,
    private crService: ChangeRequestService,
    public router: Router,
    private cdr: ChangeDetectorRef,
    private crNotif: NotificationService  // 🆕
  ) {}

  ngOnInit(): void {
    this.loadPendingCount();

    // ✅ Recharger à chaque navigation
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd), takeUntil(this.destroy$))
      .subscribe(() => this.loadPendingCount());

    // ✅ Recharger quand une CR est créée/approuvée/rejetée
    this.crNotif.refresh$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.loadPendingCount());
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
}