import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-login-component',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login-component.html',
  styleUrl: './login-component.css',
})
export class LoginComponent {
email = '';
  password = '';
  errorMsg = '';
  loading = false;
  private auth = inject(AuthService)
  private router = inject(Router)
  constructor( ) {}

  submit() {
    this.loading = true;
    this.errorMsg = '';

    this.auth.login({ email: this.email, password: this.password }).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate(['/accueil']);
      },
      error: () => {
        this.loading = false;
        this.errorMsg = 'Email ou mot de passe incorrect';
      }
    });
  }
}
