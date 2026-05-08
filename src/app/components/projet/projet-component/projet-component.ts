import { Component, inject } from '@angular/core';

import { ProjetService } from '../../../services/projet-service';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { catchError, Observable, of } from 'rxjs';
import { Header } from '../../header/header';
import { Sidebar } from '../../sidebar/sidebar';
import { Projet, ProjetListDto } from '../../../models/projet.model';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-projet-component',
  imports: [CommonModule, RouterModule , Header , Sidebar],
  standalone: true,
  templateUrl: './projet-component.html',
  styleUrl: './projet-component.css',
})
export class ProjetComponent {
 projets!: Observable<ProjetListDto[]>;
  errorMsg = '';
  showDeleteModal = false;
  selectedProjetId: number | null = null;

  role: string = '';

  private projetService = inject(ProjetService);
  private router = inject(Router);
  private authService = inject(AuthService); 

  constructor() {
    this.loadUserRole();
    this.loadProjets();
  }

  // ✅ récupérer rôle correctement
  loadUserRole(): void {
    const roleFromToken = this.authService.getUserRole();

    if (roleFromToken) {
      this.role = roleFromToken.toLowerCase().replace('role_', '');
    }

    console.log('ROLE = ', this.role);
  }

 
  isCommercialOrAdmin(): boolean {
  return this.role === 'commercial' || this.role === 'admin';
}

  loadProjets(): void {
    this.projets = this.projetService.getAllProjets().pipe(
      catchError((err) => {
        console.error(err);
        this.errorMsg = 'Erreur lors du chargement des projets';
        return of([]);
      })
    );
  }

  goToNewProjet(): void {
    this.router.navigate(['/ajouterProjet']);
  }

  openDeleteModal(id: number): void {
    this.selectedProjetId = id;
    this.showDeleteModal = true;
  }

  confirmDelete(): void {
    if (this.selectedProjetId == null) return;

    this.projetService.deleteProjet(this.selectedProjetId).subscribe({
      next: () => {
        this.errorMsg = '';
        this.closeModal();
        this.loadProjets();
      },
      error: (err) => {
        console.error(err);
        this.errorMsg = 'Erreur lors de la suppression';
      }
    });
  }

  closeModal(): void {
    this.showDeleteModal = false;
    this.selectedProjetId = null;
  }

  goToDetail(id: number): void {
    this.router.navigate(['/detailProjet', id]);
  }
}