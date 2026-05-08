import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProjetService } from '../../services/projet-service';
import { finalize } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-detail-type-projet',
  standalone: true,
  imports: [CommonModule, FormsModule , Header, Sidebar],
  templateUrl: './detail-type-projet.html',
  styleUrl: './detail-type-projet.css',
})
export class DetailTypeProjet {
 
   typeProjet: any = null;
  loading = true;

  groupedPhases: any[] = [];

  newPhase = {
    nomPhase: '',
    ordre: 1,
    groupe: 1
  };

  newDocument = '';
  selectedPhaseId: number | null = null;

  constructor(
    private route: ActivatedRoute,
    private service: ProjetService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) {}

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id) {
      this.loading = false;
      return;
    }

    this.loadData(id);
  }

  loadData(id: number) {
    this.loading = true;

    this.service.getTypeProjetById(id)
      .pipe(finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (data) => {
          this.typeProjet = data;
          this.groupPhases();
          this.cdr.detectChanges();
        },
        error: (err) => {
          console.error(err);
          this.typeProjet = null;
          this.cdr.detectChanges();
        }
      });
  }

  groupPhases() {
  const phases = [...this.typeProjet.phasesModele].sort((a, b) => a.ordre - b.ordre);
  const map = new Map<number, any[]>();

  phases.forEach(phase => {
    const key = phase.ordre;  // ← groupe par ordre uniquement

    if (!map.has(key)) {
      map.set(key, []);
    }

    map.get(key)!.push(phase);
  });

  this.groupedPhases = Array.from(map.values());
}

  addPhase() {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    Swal.fire({
      title: 'Confirmer l’ajout',
      text: 'Voulez-vous ajouter cette phase ?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Oui, ajouter',
      cancelButtonText: 'Non'
    }).then((result) => {
      if (result.isConfirmed) {
        this.service.addPhase(id, this.newPhase).subscribe({
          next: () => {
            this.loadData(id);

            Swal.fire({
              icon: 'success',
              title: 'Ajouté',
              text: 'La phase a été ajoutée avec succès',
              timer: 2000,
              showConfirmButton: false
            });

            this.newPhase = {
              nomPhase: '',
              ordre: 1,
              groupe: 1
            };
          },
          error: () => {
            Swal.fire({
              icon: 'error',
              title: 'Erreur',
              text: 'Impossible d’ajouter la phase'
            });
          }
        });
      }
    });
  }

  addDocument() {
    if (!this.selectedPhaseId) return;

    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.service.addDocument(this.selectedPhaseId, this.newDocument).subscribe({
      next: () => {
        this.loadData(id);

        Swal.fire({
          icon: 'success',
          title: 'Document ajouté',
          timer: 2000,
          showConfirmButton: false
        });

        this.newDocument = '';
      },
      error: () => {
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: 'Ajout du document échoué'
        });
      }
    });
  }

  supprimerPhase(index: number) {
    const phase = this.typeProjet?.phasesModele?.[index];
    if (!phase?.idPhase) return;

    Swal.fire({
      title: 'Confirmer suppression ?',
      text: 'Cette phase sera supprimée définitivement',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, supprimer',
      cancelButtonText: 'Annuler'
    }).then((result) => {
      if (!result.isConfirmed) return;

      this.service.deletePhase(phase.idPhase).subscribe({
        next: () => {
          this.typeProjet = {
            ...this.typeProjet,
            phasesModele: this.typeProjet.phasesModele
              .filter((p: any) => p.idPhase !== phase.idPhase)
              .map((p: any, index: number) => ({
                ...p,
                ordre: index + 1
              }))
          };

          this.groupPhases();
          this.cdr.detectChanges();

          Swal.fire({
            icon: 'success',
            title: 'Supprimée',
            text: 'La phase a été supprimée avec succès'
          });
        },
        error: (err) => {
          console.error(err);

          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Suppression impossible'
          });
        }
      });
    });
  }

  supprimerDocumentModele(phaseIndex: number, doc: any) {
    if (!doc?.idDocumentModele) return;

    Swal.fire({
      title: 'Supprimer ce document ?',
      text: '⚠️ Cette action est irréversible',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui',
      cancelButtonText: 'Non',
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6'
    }).then(result => {
      if (!result.isConfirmed) return;

      this.service.deleteDocumentModele(doc.idDocumentModele).subscribe({
        next: () => {
          this.typeProjet = {
            ...this.typeProjet,
            phasesModele: this.typeProjet.phasesModele.map((p: any, i: number) => {
              if (i !== phaseIndex) return p;

              return {
                ...p,
                documentsModele: p.documentsModele.filter(
                  (d: any) => d.idDocumentModele !== doc.idDocumentModele
                )
              };
            })
          };

          this.groupPhases();
          this.cdr.detectChanges();

          Swal.fire({
            icon: 'success',
            title: 'Supprimé',
            text: 'Document supprimé avec succès'
          });
        },
        error: () => {
          Swal.fire('Erreur', 'Suppression échouée', 'error');
        }
      });
    });
  }

  goBack() {
    this.router.navigate(['/typesProjet']);
  }
  
}