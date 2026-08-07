import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { Observable, of, Subscription } from 'rxjs';
import { Tache } from '../../models/taches.model';
import { TacheService } from '../../services/tache-service';
import { FormsModule, NgForm } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService, User } from '../../services/auth.service';
import Swal from 'sweetalert2';
import { TacheRefreshService } from '../../services/tache-refresh-service';
@Component({
  selector: 'app-tache-component',
  imports: [FormsModule, CommonModule],
  templateUrl: './tache-component.html',
  styleUrl: './tache-component.css',
})
export class TacheComponent {
   @Input() phaseId!: number;
private tacheSub!: Subscription;
  taches: Tache[] = [];
  newTache: Tache = { titre: '', description: '' };
  selectedUserId: number | null = null;
  users: User[] = [];
  errorMsg: string = '';
  currentUser!: User;
  isPlanificateur: boolean = false;
  loaded: boolean = false;
@Input() isBlocked: boolean = false;
  constructor(
    private tacheService: TacheService,
    private authService: AuthService,
    private cd: ChangeDetectorRef,
    private tacheEventService: TacheRefreshService
  ) {}

ngOnInit() {
  this.tacheSub = this.tacheEventService.tacheCreee.subscribe((phaseId: number) => {
    if (phaseId === this.phaseId) {
      this.loadTaches();
      // Reset après consommation pour éviter rechargement au prochain ngOnInit
      this.tacheEventService.reset();
    }
  });
}
  ngOnDestroy() {
    this.tacheSub?.unsubscribe(); // éviter les fuites mémoire
  }
  ngOnChanges() {
    if (this.phaseId) {
      this.loaded = false;
      this.initData();
    }
  }
get completedTasks(): number {
  return this.taches.filter(t => t.statut === 'TERMINEE').length;
}

get totalTasks(): number {
  return this.taches.length;
}
  initData() {
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        this.currentUser = user;
        this.isPlanificateur = user.role === 'PLANIFICATEUR' || user.role === 'ADMIN';
        this.cd.detectChanges(); // ← rôle chargé, forcer mise à jour
        this.loadUsers();
        this.loadTaches();
      },
      error: () => {
        this.errorMsg = 'Erreur chargement utilisateur';
        this.cd.detectChanges();
      }
    });
  }

loadTaches() {
  if (!this.phaseId) return; // garde

  this.tacheService.getTachesByPhase(this.phaseId).subscribe({
    next: (data) => {
      if (this.isPlanificateur) {
        this.taches = data;
      } else if (this.currentUser) {
        this.taches = data.filter(t => t.user?.id === this.currentUser.id);
      } else {
        // currentUser pas encore chargé → recharger après init
        this.taches = data;
      }
      this.loaded = true;
      this.cd.detectChanges();
    },
    error: () => {
      this.errorMsg = 'Erreur chargement tâches';
      this.loaded = true;
      this.cd.detectChanges();
    }
  });
}
  loadUsers() {
    if (!this.isPlanificateur) return;

    this.authService.getUsers().subscribe({
      next: (data) => {
        this.users = data;
        this.cd.detectChanges(); // ← users chargés, forcer affichage
      },
      error: (err: HttpErrorResponse) => {
        console.error('Erreur chargement utilisateurs:', err);
        this.errorMsg = 'Erreur chargement utilisateurs';
        this.cd.detectChanges();
      }
    });
  }

  addTache(form: NgForm) {
    if (!this.newTache.titre) {
      Swal.fire('Erreur', 'Titre obligatoire', 'error');
      return;
    }

    if (!this.selectedUserId) {
      Swal.fire('Erreur', 'Choisir utilisateur', 'error');
      return;
    }

    Swal.fire({
      title: 'Ajouter la tâche ?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Oui',
      cancelButtonText: 'Non'
    }).then(result => {
      if (result.isConfirmed) {
        this.tacheService
          .createTache(this.phaseId, this.selectedUserId!, this.newTache)
          .subscribe({
            next: (created) => {
              this.taches = [...this.taches, created];
              Swal.fire('Succès', 'Tâche ajoutée', 'success');
              form.resetForm();
              this.cd.detectChanges();
            },
            error: (err: HttpErrorResponse) => {
              if (err.status === 403)
                Swal.fire('Erreur', '⛔ Planificateur seulement', 'error');
              else
                Swal.fire('Erreur', 'Erreur création', 'error');
            }
          });
      }
    });
  }

  deleteTache(id: number) {
    Swal.fire({
      title: 'Supprimer ?',
      text: 'Action irréversible',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui',
      cancelButtonText: 'Non'
    }).then(result => {
      if (result.isConfirmed) {
        this.tacheService.deleteTache(id).subscribe({
          next: () => {
            this.taches = this.taches.filter(t => t.idTache !== id);
            Swal.fire('Supprimé', 'Tâche supprimée', 'success');
            this.cd.detectChanges();
          },
          error: (err: HttpErrorResponse) => {
            if (err.status === 403)
              Swal.fire('Erreur', '⛔ Planificateur seulement', 'error');
            else
              Swal.fire('Erreur', 'Erreur suppression', 'error');
          }
        });
      }
    });
  }

changeStatut(tache: Tache, statut: string) {

  this.tacheService
    .updateStatut(tache.idTache!, statut)
    .subscribe({

      next: (updated) => {

        // ✅ update object
        tache.statut = updated.statut;

        // ✅ forcer refresh tableau
        this.taches = [...this.taches];

        // ✅ detect change
        this.cd.detectChanges();

        Swal.fire(
          'Succès',
          'Statut mis à jour',
          'success'
        );

      },

      error: () => {

        Swal.fire(
          'Erreur',
          'Impossible de modifier',
          'error'
        );

        this.cd.detectChanges();
      }
    });
}
}
  
//   @Input() phaseId!: number;

//   taches: Tache[] = [];

//   newTache: Tache = { titre: '', description: '' };
//   selectedUserId: number | null = null; // ✅ important

//   users: User[] = [];
//   errorMsg: string = '';

//   currentUser!: User;
//   isPlanificateur: boolean = false;
//   loaded: boolean = false;

//   constructor(
//     private tacheService: TacheService,
//     private authService: AuthService,
//     private cd: ChangeDetectorRef
//   ) {}

//   ngOnChanges() {
//     if (this.phaseId) {
//       this.loaded = false;
//       this.initData();
//     }
//   }

//   // ✅ INIT
//   initData() {
//     this.authService.getCurrentUser().subscribe({
//       next: (user) => {
//         this.currentUser = user;
//         this.isPlanificateur =
//   user.role === 'planificateur' || user.role === 'ADMIN';
//         this.loadUsers();
//         this.loadTaches();
//       },
//       error: () => this.errorMsg = 'Erreur chargement utilisateur'
//     });
//   }

//   // ✅ LOAD TACHES
//   loadTaches() {
//     this.tacheService.getTachesByPhase(this.phaseId).subscribe({
//       next: (data) => {
//         this.taches = this.isPlanificateur
//           ? data
//           : data.filter(t => t.user?.id === this.currentUser.id);

//         this.loaded = true;
//       },
//       error: () => {
//         this.errorMsg = 'Erreur chargement tâches';
//         this.loaded = true;
//       }
//     });
//   }

//   // ✅ LOAD USERS
// loadUsers() {
//   if (!this.isPlanificateur) return;

//   this.authService.getUsers().subscribe({
//     next: (data) => {
//       console.log('Users loaded successfully:', data);
//       this.users = data;
//     },
//     error: (err: HttpErrorResponse) => {
//       console.error('Erreur chargement utilisateurs:', err);
//       console.error('Status:', err.status);
//       console.error('Message:', err.message);
//       console.error('Body:', err.error);

//       this.errorMsg = 'Erreur chargement utilisateurs';
//     }
//   });
// }

//   // ✅ AJOUT AVEC RESET FORM
//   addTache(form: NgForm) {

//     if (!this.newTache.titre) {
//       Swal.fire('Erreur', 'Titre obligatoire', 'error');
//       return;
//     }

//     if (!this.selectedUserId) {
//       Swal.fire('Erreur', 'Choisir utilisateur', 'error');
//       return;
//     }

//     Swal.fire({
//       title: 'Ajouter la tâche ?',
//       icon: 'question',
//       showCancelButton: true,
//       confirmButtonText: 'Oui',
//       cancelButtonText: 'Non'
//     }).then(result => {

//       if (result.isConfirmed) {

//         this.tacheService
//           .createTache(this.phaseId, this.selectedUserId!, this.newTache)
//           .subscribe({
//             next: (created) => {

//               // ✅ affichage direct
//               this.taches = [...this.taches, created];

//               Swal.fire('Succès', 'Tâche ajoutée', 'success');

//               // ✅ RESET TOTAL FORMULAIRE
//               form.resetForm();

//               // 🔥 forcer Angular refresh
//               this.cd.detectChanges();
//             },
//             error: (err: HttpErrorResponse) => {
//               if (err.status === 403)
//                 Swal.fire('Erreur', '⛔ Planificateur seulement', 'error');
//               else
//                 Swal.fire('Erreur', 'Erreur création', 'error');
//             }
//           });

//       }

//     });
//   }

//   // ✅ DELETE
//   deleteTache(id: number) {

//     Swal.fire({
//       title: 'Supprimer ?',
//       text: 'Action irréversible',
//       icon: 'warning',
//       showCancelButton: true,
//       confirmButtonText: 'Oui',
//       cancelButtonText: 'Non'
//     }).then(result => {

//       if (result.isConfirmed) {

//         this.tacheService.deleteTache(id).subscribe({
//           next: () => {

//             this.taches = this.taches.filter(t => t.idTache !== id);

//             Swal.fire('Supprimé', 'Tâche supprimée', 'success');

//             this.cd.detectChanges();
//           },
//           error: (err: HttpErrorResponse) => {
//             if (err.status === 403)
//               Swal.fire('Erreur', '⛔ Planificateur seulement', 'error');
//             else
//               Swal.fire('Erreur', 'Erreur suppression', 'error');
//           }
//         });

//       }

//     });
//   }
// }
