import { Component, Input, } from '@angular/core';
import { BehaviorSubject, catchError, combineLatest, map, Observable, of, shareReplay, switchMap, take } from 'rxjs';
import { ProjetService } from '../../../services/projet-service';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Header } from '../../header/header';
import { Sidebar } from '../../sidebar/sidebar';
import { Phase } from '../../../models/phase.model';
import { Document } from '../../document/document';
import { TacheComponent } from '../../tache-component/tache-component';
import { AuthService } from '../../../services/auth.service';
import { FormsModule } from '@angular/forms';
import { ChangeRequestService } from '../../../services/change-request-service';
import { NotificationService } from '../../../services/notification-service';
import Swal from 'sweetalert2';


@Component({
  selector: 'app-phase-detail',
  imports: [CommonModule,RouterModule , Sidebar , Document, TacheComponent, FormsModule],
  templateUrl: './phase-detail.html',
  styleUrl: './phase-detail.css',
})
export class PhaseDetail {

   cr = {
    title: '',
    description: '',
  };
  @Input() isBlocked: boolean = false;
 
  private refreshTrigger$ = new BehaviorSubject<void>(undefined);
 
  activeTab: 'documents' | 'taches' | 'actions' = 'documents';
 
  phases$: Observable<Phase[]>;
  selectedPhase$: Observable<Phase | null>;
  errorMsg = '';
 
  currentUserRole: string | null = null;
  canTerminatePhase = false;
 
  // 🔒 Blocage projet si CR EN_ATTENTE
  isProjectBlocked = false;
 
  trackByPhaseId = (_: number, ph: Phase) => ph.idPhase;
 
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private projetService: ProjetService,
    private authService: AuthService,
    private changeRequestService: ChangeRequestService,
       private crNotif: NotificationService
  ) {
    this.currentUserRole = this.authService.getUserRole();
    this.canTerminatePhase =
      this.currentUserRole === 'ADMIN' || this.currentUserRole === 'PLANIFICATEUR';
 
    const idProjet$ = this.route.paramMap.pipe(
      map(params => Number(params.get('id'))),
      map(idProjet => (isNaN(idProjet) ? 0 : idProjet))
    );
 
    const phaseId$ = this.route.paramMap.pipe(
      map(params => Number(params.get('phaseId'))),
      map(phaseId => (isNaN(phaseId) ? 0 : phaseId))
    );
 
    this.phases$ = combineLatest([idProjet$, this.refreshTrigger$]).pipe(
      switchMap(([idProjet]) => {
        if (!idProjet) return of([] as Phase[]);
 
        // 🔒 Vérifier si une CR EN_ATTENTE existe pour ce projet
        this.changeRequestService.hasPendingForProjet(idProjet).subscribe({
          next: blocked => (this.isProjectBlocked = blocked),
          error: err => console.error('Erreur vérification CR projet:', err),
        });
 
        return this.projetService.getPhasesByProjet(idProjet).pipe(
          catchError(err => {
            console.error(err);
            this.errorMsg = 'Erreur lors du chargement des phases';
            return of([] as Phase[]);
          })
        );
      }),
      map(phases => [...phases].sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0))),
      shareReplay(1)
    );
 
    this.selectedPhase$ = combineLatest([this.phases$, phaseId$]).pipe(
      map(([phases, phaseId]) => phases.find(p => p.idPhase === phaseId) ?? null),
      shareReplay(1)
    );

  


  }
 
  goToPhase(ph: Phase): void {
    // 🔒 Bloquer la navigation si CR en attente
    if (this.isProjectBlocked) {
      this.errorMsg =
        'Une Change Request est en attente de validation. Toutes les phases sont bloquées.';
      return;
    }
 
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
 
    this.phases$.pipe(take(1)).subscribe(phases => {
      const previousGroup = ph.ordre - 1;
 
      if (previousGroup > 0) {
        const previousPhases = phases.filter(p => p.ordre === previousGroup);
        const allFinished = previousPhases.every(p => p.statut === 'terminee');
 
        if (!allFinished) {
          this.errorMsg = `Toutes les phases de l'ordre ${previousGroup} doivent être terminées avant de continuer`;
          return;
        }
      }
 
      this.errorMsg = '';
      this.router.navigate(['/projet', idProjet, 'phase', ph.idPhase]);
    });
  }
 
  isPhaseAccessible(ph: Phase, phases: Phase[]): boolean {
    const previousGroup = ph.ordre - 1;
    if (previousGroup <= 0) return true;
    const previousPhases = phases.filter(p => p.ordre === previousGroup);
    return previousPhases.every(p => p.statut === 'terminee');
  }
 
  isActive(ph: Phase): boolean {
    const phaseId = Number(this.route.snapshot.paramMap.get('phaseId'));
    return ph.idPhase === phaseId;
  }
 
  backToProjet(): void {
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
    this.router.navigate(['/projet', idProjet]);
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
 
  changeStatut(newStatut: Phase['statut']): void {
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
    const idPhase = Number(this.route.snapshot.paramMap.get('phaseId'));
 
    if (!idProjet || !idPhase) return;
 
    this.projetService.updatePhaseStatut(idProjet, idPhase, newStatut).subscribe({
      next: () => {
        this.errorMsg = '';
        this.reloadPhases();
      },
      error: err => {
        console.error(err);
        this.errorMsg = 'Erreur lors de la mise à jour du statut';
      },
    });
  }
 
  onDocumentAdded(): void {
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
    const idPhase = Number(this.route.snapshot.paramMap.get('phaseId'));
 
    if (!idProjet || !idPhase) return;
 
    this.projetService.refreshPhaseStatut(idProjet, idPhase).subscribe({
      next: () => {
        this.errorMsg = '';
        this.reloadPhases();
      },
      error: err => {
        console.error(err);
        this.errorMsg = 'Erreur lors du rafraîchissement automatique du statut';
      },
    });
  }
 
  terminerPhase(): void {
    // 🔒 Bloquer si CR en attente
    if (this.isProjectBlocked) {
      this.errorMsg =
        'Une Change Request est en attente de validation. Impossible de terminer la phase.';
      return;
    }
 
    if (!this.canTerminatePhase) {
      this.errorMsg = "Vous n'avez pas le droit de terminer cette phase";
      return;
    }
 
    const idProjet = Number(this.route.snapshot.paramMap.get('id'));
    const idPhase = Number(this.route.snapshot.paramMap.get('phaseId'));
 
    if (!idProjet || !idPhase) return;
 
    this.projetService.updatePhaseStatut(idProjet, idPhase, 'terminee').subscribe({
      next: () => {
        this.errorMsg = '';
        this.reloadPhases();
      },
      error: err => {
        console.error(err);
        this.errorMsg = 'Erreur lors de la mise à jour du statut';
      },
    });
  }
 
submitCR(): void {
  const projetPhaseId = Number(this.route.snapshot.paramMap.get('phaseId'));
  const userId = this.authService.getUserId();

  if (!userId) {
    Swal.fire({
      icon: 'error',
      title: 'Erreur',
      text: 'Utilisateur non connecté'
    });
    return;
  }

  // 🔥 CONFIRMATION OUI / NON
  Swal.fire({
    title: 'Confirmer l’envoi ?',
    text: 'Voulez-vous envoyer cette Change Request ?',
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Oui, envoyer',
    cancelButtonText: 'Non, annuler'
  }).then((result) => {

    if (result.isConfirmed) {

      // 👉 appel API seulement si OUI
      this.changeRequestService.create(this.cr, projetPhaseId, userId).subscribe({
        next: () => {

          this.isProjectBlocked = true;
          this.crNotif.notify();

          Swal.fire({
            icon: 'success',
            title: 'Envoyé !',
            text: 'Change Request envoyée avec succès.',
            confirmButtonText: 'OK'
          });

          this.cr = { title: '', description: '' };
          this.reloadPhases();
        },

        error: err => {
          console.error(err);

          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: "Erreur lors de l'envoi de la Change Request"
          });
        }
      });

    } 
    // ❌ sinon rien ne se passe
  });
}
  private reloadPhases(): void {
    this.refreshTrigger$.next();
  }
}
//   cr = {
//   title: '',
//   description: '',
 
// };
//  private refreshTrigger$ = new BehaviorSubject<void>(undefined);

//   activeTab: 'documents' | 'taches' | 'actions' = 'documents';

//   phases$: Observable<Phase[]>;
//   selectedPhase$: Observable<Phase | null>;
//   errorMsg = '';

//   // ✅ role current user
//   currentUserRole: string | null = null;
//   canTerminatePhase = false;

//   trackByPhaseId = (_: number, ph: Phase) => ph.idPhase;

//   constructor(
//     private route: ActivatedRoute,
//     private router: Router,
//     private projetService: ProjetService,
//     private authService: AuthService,
//      private changeRequestService: ChangeRequestService
//   ) {
//     // ✅ current role
//     this.currentUserRole = this.authService.getUserRole();
//     this.canTerminatePhase =
//       this.currentUserRole === 'ADMIN' ||
//       this.currentUserRole === 'PLANIFICATEUR';

//     const idProjet$ = this.route.paramMap.pipe(
//       map(params => Number(params.get('id'))),
//       map(idProjet => (isNaN(idProjet) ? 0 : idProjet))
//     );

//     const phaseId$ = this.route.paramMap.pipe(
//       map(params => Number(params.get('phaseId'))),
//       map(phaseId => (isNaN(phaseId) ? 0 : phaseId))
//     );

//     this.phases$ = combineLatest([idProjet$, this.refreshTrigger$]).pipe(
//       switchMap(([idProjet]) => {
//         if (!idProjet) return of([] as Phase[]);

//         return this.projetService.getPhasesByProjet(idProjet).pipe(
//           catchError((err) => {
//             console.error(err);
//             this.errorMsg = 'Erreur lors du chargement des phases';
//             return of([] as Phase[]);
//           })
//         );
//       }),
//       map(phases => [...phases].sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0))),
//       shareReplay(1)
//     );

//     this.selectedPhase$ = combineLatest([this.phases$, phaseId$]).pipe(
//       map(([phases, phaseId]) => phases.find(p => p.idPhase === phaseId) ?? null),
//       shareReplay(1)
//     );
//   }

//  goToPhase(ph: Phase): void {
//   const idProjet = Number(this.route.snapshot.paramMap.get('id'));

//   this.phases$.pipe(take(1)).subscribe(phases => {

//     const previousGroup = ph.ordre - 1;

//     if (previousGroup > 0) {
//       const previousPhases = phases.filter(p => p.ordre === previousGroup);

//       const allFinished = previousPhases.every(p => p.statut === 'terminee');

//       if (!allFinished) {
//         this.errorMsg =
//           `Toutes les phases de l'ordre ${previousGroup} doivent être terminées avant de continuer`;
//         return;
//       }
//     }

//     this.errorMsg = '';
//     this.router.navigate(['/projet', idProjet, 'phase', ph.idPhase]);
//   });
// }

// isPhaseAccessible(ph: Phase, phases: Phase[]): boolean {
//   const previousGroup = ph.ordre - 1;

//   if (previousGroup <= 0) return true;

//   const previousPhases = phases.filter(p => p.ordre === previousGroup);

//   return previousPhases.every(p => p.statut === 'terminee');
// }

//   isActive(ph: Phase): boolean {
//     const phaseId = Number(this.route.snapshot.paramMap.get('phaseId'));
//     return ph.idPhase === phaseId;
//   }

//   backToProjet(): void {
//     const idProjet = Number(this.route.snapshot.paramMap.get('id'));
//     this.router.navigate(['/projet', idProjet]);
//   }

//   phaseLabel(s: Phase['statut']): string {
//     if (s === 'terminee') return 'Terminée';
//     if (s === 'en_cours') return 'En cours';
//     return 'Non commencée';
//   }

//   phaseBadgeClass(s: Phase['statut']) {
//     return {
//       done: s === 'terminee',
//       progress: s === 'en_cours',
//       todo: s === 'non_commencee',
//     };
//   }

//   changeStatut(newStatut: Phase['statut']): void {
//     const idProjet = Number(this.route.snapshot.paramMap.get('id'));
//     const idPhase = Number(this.route.snapshot.paramMap.get('phaseId'));

//     if (!idProjet || !idPhase) return;

//     this.projetService.updatePhaseStatut(idProjet, idPhase, newStatut).subscribe({
//       next: () => {
//         this.errorMsg = '';
//         this.reloadPhases();
//       },
//       error: (err) => {
//         console.error(err);
//         this.errorMsg = 'Erreur lors de la mise à jour du statut';
//       }
//     });
//   }

//   onDocumentAdded(): void {
//     const idProjet = Number(this.route.snapshot.paramMap.get('id'));
//     const idPhase = Number(this.route.snapshot.paramMap.get('phaseId'));

//     if (!idProjet || !idPhase) return;

//     this.projetService.refreshPhaseStatut(idProjet, idPhase).subscribe({
//       next: () => {
//         this.errorMsg = '';
//         this.reloadPhases();
//       },
//       error: (err) => {
//         console.error(err);
//         this.errorMsg = 'Erreur lors du rafraîchissement automatique du statut';
//       }
//     });
//   }

//   terminerPhase(): void {
//     if (!this.canTerminatePhase) {
//       this.errorMsg = 'Vous n’avez pas le droit de terminer cette phase';
//       return;
//     }

//     const idProjet = Number(this.route.snapshot.paramMap.get('id'));
//     const idPhase = Number(this.route.snapshot.paramMap.get('phaseId'));

//     if (!idProjet || !idPhase) return;

//     this.projetService.updatePhaseStatut(idProjet, idPhase, 'terminee').subscribe({
//       next: () => {
//         this.errorMsg = '';
//         this.reloadPhases();
//       },
//       error: (err) => {
//         console.error(err);
//         this.errorMsg = 'Erreur lors de la mise à jour du statut';
//       }
//     });
//   }

//   private reloadPhases(): void {
//     this.refreshTrigger$.next();
//   }

//   submitCR(): void {
//   const projetPhaseId = Number(this.route.snapshot.paramMap.get('phaseId'));
//   const userId = this.authService.getUserId();

//   if (!userId) {
//     this.errorMsg = 'Utilisateur non connecté';
//     return;
//   }

//   this.changeRequestService.create(this.cr, projetPhaseId, userId).subscribe({
//     next: () => {
//       this.errorMsg = '';
//       alert('Change Request envoyée avec succès');
//       this.cr = {
//         title: '',
//         description: '',
       
//       };
//     },
//     error: (err) => {
//       console.error(err);
//       this.errorMsg = 'Erreur lors de l’envoi de la Change Request';
//     }
//   });
// }
// }