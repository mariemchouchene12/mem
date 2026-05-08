import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ProjetService } from '../../services/projet-service';
import { catchError, Observable, of } from 'rxjs';
import { ProjetListDto } from '../../models/projet.model';
import { Router } from '@angular/router';

@Component({
  selector: 'app-accueil',
  imports: [FormsModule, CommonModule],
  templateUrl: './accueil.html',
  styleUrl: './accueil.css',
})
export class Accueil {


   private projetService = inject(ProjetService);
   private router = inject(Router)

  projets!: Observable<ProjetListDto[]>;

  errorMsg = '';

  constructor() {
    this.loadProjets();
  }

  loadProjets() {
    this.projets = this.projetService.getAllProjets().pipe(
      catchError(err => {
        console.error(err);
        this.errorMsg = 'Erreur chargement projets';
        return of([]);
      })
    );
  }

  goToDetail(id: number): void {
  this.router.navigate(['/detailProjet', id]);
}
goToProfile(): void {
  this.router.navigate(['/profil']);
}
}
