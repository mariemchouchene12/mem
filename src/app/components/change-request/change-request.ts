import { ChangeDetectorRef, Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { ChangeRequestService } from '../../services/change-request-service';
import { Sidebar } from '../sidebar/sidebar';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { NotificationService } from '../../services/notification-service';
import Swal from 'sweetalert2';
@Component({
  selector: 'app-change-request',
  imports: [Sidebar, CommonModule],
  templateUrl: './change-request.html',
  styleUrl: './change-request.css',
})
export class ChangeRequest {
 changeRequests: any[] = [];
  errorMsg = '';
  adminId!: number;

  constructor(
    private crService: ChangeRequestService,
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private crNotif: NotificationService
  ) {}

  ngOnInit(): void {
    this.adminId = this.authService.getUserId()!;

    this.loadCR();

    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        if (event.url.includes('/changeRequest')) {
          this.loadCR();
        }
      });
  }

  loadCR(): void {
    this.crService.getAll().subscribe({
      next: (data) => {
        this.changeRequests = data;
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorMsg = 'Erreur chargement Change Requests';
        this.cdr.detectChanges();
      }
    });
  }

  // approve(id: number): void {
  //   this.crService.approve(id, this.adminId).subscribe({
  //     next: () => this.loadCR()
  //   });
  // }

  // reject(id: number): void {
  //   this.crService.reject(id, this.adminId).subscribe({
  //     next: () => this.loadCR()
  //   });
  // }
 approve(id: number): void {
  Swal.fire({
    title: 'Confirmer l’approbation ?',
    text: 'Voulez-vous vraiment approuver cette demande ?',
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Oui, approuver',
    cancelButtonText: 'Non',
  }).then((result) => {
    if (result.isConfirmed) {
      this.crService.approve(id, this.adminId).subscribe({
        next: () => {
          this.crNotif.notify();
          this.loadCR();

          Swal.fire('Approuvé !', 'La demande a été validée.', 'success');
        }
      });
    }
  });
}

reject(id: number): void {
  Swal.fire({
    title: 'Confirmer le refus ?',
    text: 'Voulez-vous vraiment refuser cette demande ?',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Oui, refuser',
    cancelButtonText: 'Non',
  }).then((result) => {
    if (result.isConfirmed) {
      this.crService.reject(id, this.adminId).subscribe({
        next: () => {
          this.crNotif.notify();
          this.loadCR();

          Swal.fire('Refusé !', 'La demande a été refusée.', 'success');
        }
      });
    }
  });
}
}