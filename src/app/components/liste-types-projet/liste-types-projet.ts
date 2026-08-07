import { ChangeDetectorRef, Component } from '@angular/core';
import { ProjetService } from '../../services/projet-service';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-liste-types-projet',
  standalone: true,
  imports: [CommonModule, Header, Sidebar],
  templateUrl: './liste-types-projet.html',
  styleUrl: './liste-types-projet.css',
})
export class ListeTypesProjet {
  typesProjet: any[] = [];
  loading: boolean = true;
  

  constructor(
    private projetService: ProjetService,
    private router: Router,
    private cd: ChangeDetectorRef
  ) {}
  

  ngOnInit(): void {
    this.loadTypesProjet();
  }

  loadTypesProjet(): void {
    this.loading = true;
    this.cd.detectChanges(); // 👈 force UI update

    this.projetService.getTypesProjet().subscribe({
      next: (data: any) => {
        console.log("DATA TYPES PROJET =>", data);

        this.typesProjet = Array.isArray(data) ? data : data?.content || [];

        this.loading = false;
        this.cd.detectChanges(); // 👈 مهم برشا
      },
      error: (err) => {
        console.error("ERROR loading types projet =>", err);

        this.typesProjet = [];
        this.loading = false;

        this.cd.detectChanges(); 
      }
    });
  }

  goToDetail(id: number) {
    this.router.navigate(['/typeProjet', id]); 
  }

  goToTypesProjetPage() {
  this.router.navigate(['/types_projet']);
}

supprimerTypeProjet(id: number, libelle: string): void {

  Swal.fire({
    title: 'Supprimer ce type de projet ?',
    html: `Le type de projet <b>${libelle}</b> sera supprimé définitivement.`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#d33',
    cancelButtonColor: '#6c757d',
    confirmButtonText: 'Oui, supprimer',
    cancelButtonText: 'Annuler',
    reverseButtons: true
  }).then((result) => {

    if (!result.isConfirmed) {
      return;
    }

    this.projetService.deleteTypeProjet(id).subscribe({

      next: () => {

        this.typesProjet = this.typesProjet.filter(
          t => t.idTypeProjet !== id
        );

        Swal.fire({
          icon: 'success',
          title: 'Supprimé !',
          text: 'Le type de projet a été supprimé avec succès.',
          timer: 1800,
          showConfirmButton: false
        });

      },

      error: (err) => {

        Swal.fire({
          icon: 'error',
          title: 'Suppression impossible',
          text: err.error?.message || 'Une erreur est survenue.'
        });

      }

    });

  });

}
}