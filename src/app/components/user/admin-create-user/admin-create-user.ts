import { Component, inject } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-create-user',
  imports: [CommonModule , FormsModule],
  templateUrl: './admin-create-user.html',
  styleUrl: './admin-create-user.css',
})
export class AdminCreateUser {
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
      next: (data) => this.roles = data.map(r => ({ value: r, label: r })),
      error: () => this.errorMsg = "Impossible de charger les rôles"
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

    this.auth.createUserByAdmin({
      nom: this.nom,
      prenom: this.prenom,
      email: this.email,
      password: this.password,
      telephone: this.telephone,
      role: this.role,
    }).subscribe({
      next: (msg) => {
        this.loading = false;
        this.successMsg = msg || 'Utilisateur créé avec succès';
        // reset form
        this.nom = this.prenom = this.email = this.password = this.telephone = '';
        this.role = null;
      },
      error: (err) => {
        this.loading = false;
        this.errorMsg = err?.error || "Erreur lors de la création";
      },
    });
  }

}
