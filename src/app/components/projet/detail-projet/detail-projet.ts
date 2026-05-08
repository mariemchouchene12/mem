import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { ProjetService } from '../../../services/projet-service';
import { catchError, map, Observable, of, shareReplay, switchMap } from 'rxjs';
import { Header } from '../../header/header';
import { Sidebar } from '../../sidebar/sidebar';
import { Projet } from '../../../models/projet.model';
import { Phase } from '../../../models/phase.model';


@Component({
  selector: 'app-detail-projet',
  standalone: true,
  imports: [CommonModule , RouterModule , Header , Sidebar],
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
  }}


