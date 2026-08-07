import { Component } from '@angular/core';
import { ProjetService } from '../../services/projet-service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import { Router } from '@angular/router';
import { Phase } from '../../models/phase.model';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';
@Component({
  selector: 'app-types-projet',
  standalone: true,
  imports: [CommonModule, FormsModule ,  Sidebar],
  templateUrl: './types-projet.html',
  styleUrl: './types-projet.css',
})
export class TypesProjet {
libelle: string = '';

  // Initialisation avec la structure exacte de l'interface Phase
  phases: Phase[] = [
    { 
      idPhase: 0, 
      nomPhase: '', 
      ordre: 1, 
      groupe: 1,
      statut: 'non_commencee',
      documentsModele: [{ id: 0, nomDocument: '' }] 
    }
  ];

  constructor(private projetService: ProjetService,
              private router: Router) {}

  // Ajouter une phase
  ajouterPhase() {
    this.phases.push({
      idPhase: 0,
      nomPhase: '',
      ordre: this.phases.length + 1,
      groupe: 1,
      statut: 'non_commencee',
      documentsModele: [{ id: 0, nomDocument: '' }]
    });
  }

  // Supprimer une phase
  supprimerPhase(index: number) {
    this.phases.splice(index, 1);
  }

  // Ajouter un document à une phase
  ajouterDocument(phaseIndex: number) {
    this.phases[phaseIndex].documentsModele!.push({ id: 0, nomDocument: '' });
  }

  // Supprimer un document d'une phase
  supprimerDocument(phaseIndex: number, docIndex: number) {
    this.phases[phaseIndex].documentsModele!.splice(docIndex, 1);
  }

  // Soumettre le formulaire
submit() {

  // ❌ validation simple
  if (!this.libelle || this.libelle.trim() === '') {
    Swal.fire({
      icon: 'warning',
      title: 'Champ obligatoire',
      text: 'Le libellé est obligatoire ⚠️'
    });
    return;
  }

  const payload = {
    libelle: this.libelle,
    phases: this.phases.map(p => ({
      nomPhase: p.nomPhase,
      ordre: p.ordre,
      groupe: p.groupe,
      documents: p.documentsModele?.map(d => d.nomDocument) || []
    }))
  };

  this.projetService.addTypeProjet(payload).subscribe({
    next: () => {
      Swal.fire({
        icon: 'success',
        title: 'Succès',
        text: 'Type de projet ajouté avec succès ✅',
        confirmButtonText: 'Ok'
      }).then(() => {
        this.libelle = '';
        this.phases = [{
          idPhase: 0,
          nomPhase: '',
          ordre: 1,
          groupe: 1,
          statut: 'non_commencee',
          documentsModele: [{ id: 0, nomDocument: '' }]
        }];
        this.router.navigate(['/projet']);
      });
    },

    error: (err) => {
      Swal.fire({
        icon: 'error',
        title: 'Erreur',
        text: 'Impossible d\'ajouter le type de projet ❌'
      });
    }
  });
}
}