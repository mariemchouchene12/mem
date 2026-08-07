import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { ProjetService } from '../../../services/projet-service';
import { catchError, map, Observable, of, shareReplay, switchMap } from 'rxjs';
import { Header } from '../../header/header';
import { Sidebar } from '../../sidebar/sidebar';
import { Projet, ProjetRequest } from '../../../models/projet.model';
import { Phase } from '../../../models/phase.model';
import { FormsModule } from '@angular/forms';


@Component({
  selector: 'app-detail-projet',
  standalone: true,
  imports: [CommonModule , RouterModule , Header , Sidebar, FormsModule],
  templateUrl: './detail-projet.html',
  styleUrl: './detail-projet.css',
})
export class DetailProjet {
  projet$: Observable<Projet | null>;
  phases$: Observable<Phase[]>;
  errorMsg = '';

  private projetService = inject(ProjetService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  isEditMode = false;

editProjet: ProjetRequest = {
  numeroCadence: '',
  nomProjet: '',
  description: '',
  statut: undefined as any,
  idTypeProjet: 0,

  nomClient: '',
 
  emailClient: '',
  telephoneClient: '',
  adresseClient: '',
  dateFin:"",
};

  constructor() {
    this.projet$ = this.route.paramMap.pipe(
      switchMap(params => {
        const id = Number(params.get('id'));
        if (!id) {
          this.errorMsg = 'ID projet invalide';
          return of(null);
        }

        return this.projetService.getProjetById(id).pipe(
          catchError((err) => {
            console.error(err);
            this.errorMsg = 'Projet introuvable / erreur serveur';
            return of(null);
          })
        );
      }),
      shareReplay(1)
    );

    this.phases$ = this.route.paramMap.pipe(
      switchMap(params => {
        const id = Number(params.get('id'));
        if (!id) return of([] as Phase[]);

        return this.projetService.getPhasesByProjet(id).pipe(
          catchError((err) => {
            console.error(err);
            return of([] as Phase[]);
          })
        );
      }),
      map(phases => [...phases].sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0))),
      shareReplay(1)
    );
  }

  selectPhase(ph: Phase): void {
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
    this.router.navigate(['/projet', idProjet, 'phase', ph.idPhase]);
  }

  back(): void {
    this.router.navigate(['/projet']);
  }

  phaseLabel(s: Phase['statut']): string {
    if (s === 'terminee') return 'Terminée';
    if (s === 'en_cours') return 'En cours';
    return 'Non commencée';
  }

  phaseBadgeClass(s: Phase['statut']) {
    return {
      done: s === 'terminee',
      progress: s === 'en_cours',
      todo: s === 'non_commencee',
    };
  }
  enableEdit(projet: Projet) {
  this.isEditMode = true;

  this.editProjet = {
    numeroCadence: projet.numeroCadence,
    nomProjet: projet.nomProjet,
    description: projet.description,
    statut: projet.statut,
    dateFin: projet.dateFin ?? null ,
    idTypeProjet: projet.typeProjet?.idTypeProjet,
    

    nomClient: projet.client?.nom || '',
    
    emailClient: projet.client?.email || '',
    telephoneClient: projet.client?.telephone || '',
    adresseClient: projet.client?.adresse || '',
  
  };
}

cancelEdit() {
  this.isEditMode = false;
}

saveProjet(idProjet: number) {
  this.projetService.updateProjet(idProjet, this.editProjet)
    .subscribe({
      next: () => {
        this.isEditMode = false;

        this.projet$ = this.projetService.getProjetById(idProjet);
      },
      error: err => {
        console.error(err);
      }
    });
}
statusBadgeClass(statut: string): string {
  switch (statut?.toLowerCase()) {
    case 'en cours':  return 'en-cours';
    case 'terminé':
    case 'termine':   return 'termine';
    case 'en attente': return 'en-attente';
    default:          return 'en-attente';
  }
}
}


