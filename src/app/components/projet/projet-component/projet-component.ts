import { ChangeDetectorRef, Component, inject } from '@angular/core';

import { ProjetService } from '../../../services/projet-service';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, Observable, of, startWith, Subject, switchMap, tap } from 'rxjs';
import { Header } from '../../header/header';
import { Sidebar } from '../../sidebar/sidebar';
import { Projet, ProjetListDto } from '../../../models/projet.model';
import { AuthService } from '../../../services/auth.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-projet-component',
  imports: [CommonModule, RouterModule , Header , Sidebar , FormsModule],
  standalone: true,
  templateUrl: './projet-component.html',
  styleUrl: './projet-component.css',
})
export class ProjetComponent {
 searchTerm = '';
  errorMsg = '';
  showDeleteModal = false;
  selectedProjetId: number | null = null;
  role: string = '';

  filteredProjets$!: Observable<ProjetListDto[]>;
  filteredProjets: ProjetListDto[] = []; // gardé pour le compteur {{ filteredProjets.length }}

  private searchSubject = new Subject<string>();

  private projetService = inject(ProjetService);
  private router = inject(Router);
  private authService = inject(AuthService);

  constructor() {
    this.loadUserRole();
    this.setupSearchStream();
  }

  loadUserRole(): void {
    const roleFromToken = this.authService.getUserRole();
    if (roleFromToken) {
      this.role = roleFromToken.toLowerCase().replace('role_', '');
    }
  }

  isCommercialOrAdmin(): boolean {
    return this.role === 'commercial' || this.role === 'admin';
  }

  setupSearchStream(): void {
    this.filteredProjets$ = this.searchSubject.pipe(
      startWith(''), // charge la liste complète au démarrage, sans loadProjets() séparé
      debounceTime(300),
      distinctUntilChanged(),
      switchMap((term) => {
        const request$ = term
          ? this.projetService.searchProjets(term)
          : this.projetService.getAllProjets();

        return request$.pipe(
          catchError((err) => {
            console.error(err);
            this.errorMsg = 'Erreur lors du chargement des projets';
            return of([]);
          })
        );
      }),
      tap((list) => {
        this.filteredProjets = list; // juste pour le compteur dans le subtitle
        this.errorMsg = '';
      })
    );
  }

  onSearchChange(): void {
    this.searchSubject.next(this.searchTerm.trim());
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.searchSubject.next('');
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
        this.searchSubject.next(this.searchTerm);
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