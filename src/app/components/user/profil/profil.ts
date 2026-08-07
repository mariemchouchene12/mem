import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { CommonModule } from '@angular/common';
import { Header } from '../../header/header';
import { Sidebar } from '../../sidebar/sidebar';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-profil',
  imports: [CommonModule,Sidebar, FormsModule],
  standalone: true,
  templateUrl: './profil.html',
  styleUrl: './profil.css',
})
export class Profil {
   user: any;
  private router = inject(Router);

  constructor(
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.authService.getCurrentUser().subscribe({
      next: (data) => {
        this.user = data;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.cdr.detectChanges();
      }
    });
  }

  goToListUser() {
    this.router.navigate(['/listUser']);
  }
}
