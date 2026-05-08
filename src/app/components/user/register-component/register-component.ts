import { AuthService } from '../../../services/auth.service';
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-register-component',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './register-component.html',
  styleUrl: './register-component.css',
})
export class RegisterComponent implements OnInit {
 nom = '';
  prenom = '';
  email = '';
  password = '';
  telephone = '';

  role: string | null = null;
  roles: { value: string, label: string }[] = [];

  errorMsg = '';
  successMsg = '';
  loading = false;

  private auth = inject(AuthService);
  private router = inject(Router);

  ngOnInit() {
    this.loadRoles();
  }

  loadRoles() {
    this.auth.getRoles().subscribe({
      next: (data) => {
        console.log("roles =", data); // debug
        this.roles = data.map(r => ({ value: r, label: r }));
      },
      error: (err) => {
        console.error(err);
        this.errorMsg = "Impossible de charger les rôles";
      }
    });
  }

  submit() {
    if (!this.nom || !this.prenom || !this.email || !this.password) {
      this.errorMsg = 'Veuillez remplir tous les champs obligatoires.';
      return;
    }

    if (!this.role) {
      this.errorMsg = 'Veuillez sélectionner un rôle.';
      return;
    }

    this.loading = true;
    this.errorMsg = '';
    this.successMsg = '';

    this.auth.register({
      nom: this.nom,
      prenom: this.prenom,
      email: this.email,
      password: this.password,
      telephone: this.telephone,
      role: this.role,
    }).subscribe({
      next: (msg) => {
        this.loading = false;
        this.successMsg = msg || 'Inscription réussie';
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error || "Erreur d'inscription";
      },
    });
  }
}