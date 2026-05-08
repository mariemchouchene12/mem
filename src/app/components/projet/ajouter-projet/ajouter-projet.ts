import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProjetService } from '../../../services/projet-service';
import { Router, RouterModule } from '@angular/router';
import { Header } from '../../header/header';
import { Sidebar } from '../../sidebar/sidebar';
import { ProjetRequest, TypeProjet } from '../../../models/projet.model';
import { Observable } from 'rxjs';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-ajouter-projet',
  imports: [CommonModule ,ReactiveFormsModule, RouterModule, Header , Sidebar],
  standalone: true,
  templateUrl: './ajouter-projet.html',
  styleUrl: './ajouter-projet.css',
})
export class AjouterProjet {
 
  private fb = inject(FormBuilder);
  private projetService = inject(ProjetService);
  private router = inject(Router);

  loading = false;

  typesProjet$!: Observable<TypeProjet[]>;

  form = this.fb.nonNullable.group({
    nomProjet: ['', Validators.required],
    description: [''],

    statut: this.fb.nonNullable.control<
      'PROSPECT' | 'VALIDER' | 'REALISER'
    >('PROSPECT'),

    idTypeProjet: this.fb.nonNullable.control(0, [
      Validators.required,
      Validators.min(1)
    ]),

    nomClient: ['', Validators.required],
    prenomClient: ['', Validators.required],
    adresseClient: [''],
    emailClient: ['', [Validators.required, Validators.email]],
    telephoneClient: ['', Validators.required],
  });

  ngOnInit(): void {
    this.typesProjet$ = this.projetService.getTypesProjet();
  }

  submit(): void {

    console.log("SUBMIT CLICKED");

    if (this.form.invalid) {

      Swal.fire({
        icon: 'warning',
        title: 'Attention',
        text: 'Veuillez remplir tous les champs obligatoires'
      });

      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();

    const payload: ProjetRequest = {
      nomProjet: raw.nomProjet,
      description: raw.description,
      statut: raw.statut,
      idTypeProjet: Number(raw.idTypeProjet),
      nomClient: raw.nomClient,
      prenomClient: raw.prenomClient,
      adresseClient: raw.adresseClient,
      emailClient: raw.emailClient,
      telephoneClient: raw.telephoneClient,
    };

    this.loading = true;

    this.projetService.addProjet(payload).subscribe({

      next: () => {
        this.loading = false;

        Swal.fire({
          icon: 'success',
          title: 'Succès',
          text: 'Projet ajouté avec succès'
        }).then(() => {
          this.router.navigate(['/projet']);
        });
      },

      error: (err) => {
        this.loading = false;
        console.error(err);

        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: 'Erreur lors de l’ajout du projet'
        });
      }

    });
  }

  cancel(): void {
    this.router.navigate(['/projet']);
  }
  goBack(): void {
  this.router.navigate(['/projet']);}
}
