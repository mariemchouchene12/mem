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
import { CadenceService } from '../../../services/cadence-service';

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
  private cadenceService = inject(CadenceService);
  private router = inject(Router);

  loading = false;
  verifying = false;

  cadenceProjet: Record<string, any> | null = null;
  cadenceClient: Record<string, any> | null = null;
  cadenceChecked = false;
  cadenceIntrouvable = false;

  typesProjet$!: Observable<TypeProjet[]>;

  form = this.fb.nonNullable.group({
    // ===== CADENCE =====
    numeroCadence: ['', Validators.required],

    // ===== PROJET =====
    nomProjet: ['', Validators.required],
    description: [''],

    statut: this.fb.nonNullable.control<'PROSPECT' | 'VALIDER' | 'REALISER'>(
      'PROSPECT'
    ),

    idTypeProjet: this.fb.nonNullable.control(0, [
      Validators.required,
      Validators.min(1)
    ]),

    dateFin: ['', Validators.required],

    // ===== CLIENT =====
    nomClient: ['', Validators.required],

    adresseClient: [''],

    emailClient: ['', [
      Validators.required,
      Validators.email
    ]],

    telephoneClient: ['', [
      Validators.required,
      Validators.pattern('^[0-9]+$')
    ]],
  });

  ngOnInit(): void {
    this.typesProjet$ = this.projetService.getTypesProjet();
  }

  // ================= VERIFIER NUMERO CADENCE =================
  verifierNumero(): void {
    const numero = this.form.get('numeroCadence')?.value?.trim();

    if (!numero) {
      this.form.get('numeroCadence')?.markAsTouched();
      return;
    }

    this.verifying = true;
    this.cadenceProjet = null;
    this.cadenceClient = null;
    this.cadenceIntrouvable = false;

    this.cadenceService.query('PROJET', [
      {
        table: 'PROJET',
        field: 'NUMERO',
        operateur: '=',
        valeur: numero,
        isreferencingtable: false
      }
    ], 1).subscribe({
      next: (res) => {
        this.cadenceChecked = true;

        if (!res.connected || !res.data || res.data.length === 0) {
          this.verifying = false;
          this.cadenceIntrouvable = true;
          Swal.fire({
            icon: 'warning',
            title: 'Introuvable',
            text: 'Aucun projet avec ce numero dans Cadence ERP. Le projet doit d\'abord y être créé.'
          });
          return;
        }

        const p = res.data[0];
        this.cadenceProjet = p;

        // ✅ Préremplir infos projet
        this.form.patchValue({
          nomProjet: p['NOM'] ?? '',
          description: p['INFOS'] ?? ''
        });

        const clientCode = p['ID_CLIENT']?.CODE;

        if (!clientCode) {
          this.verifying = false;
          return;
        }

        // ✅ Étape 2: chercher les infos client via le CODE
        this.cadenceService.query('CLIENT', [
          {
            table: 'CLIENT',
            field: 'CODE',
            operateur: '=',
            valeur: clientCode,
            isreferencingtable: false
          }
        ], 1).subscribe({
          next: (resClient) => {
            this.verifying = false;

            if (resClient.connected && resClient.data && resClient.data.length > 0) {
              const c = resClient.data[0];
              this.cadenceClient = c;

              this.form.patchValue({
                nomClient: c['NOM'] ?? '',
                emailClient: c['MAIL'] ?? '',
                telephoneClient: c['TEL'] ?? '',
                adresseClient: c['ID_ADRESSE']?.RUE ?? ''
              });
            }

            Swal.fire({
              icon: 'success',
              title: 'Projet trouvé dans Cadence',
              text: `${p['NOM']} — Client: ${p['ID_CLIENT']?.NOM ?? 'N/A'}`,
              timer: 1800,
              showConfirmButton: false
            });
          },
          error: () => {
            this.verifying = false;
            Swal.fire({
              icon: 'success',
              title: 'Projet trouvé dans Cadence',
              text: `${p['NOM']} (infos client non récupérées)`,
              timer: 1800,
              showConfirmButton: false
            });
          }
        });
      },
      error: () => {
        this.verifying = false;
        this.cadenceChecked = true;
        this.cadenceIntrouvable = true;
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: 'Impossible de contacter Cadence ERP'
        });
      }
    });
  }

  // ================= SUBMIT =================
  submit(): void {
    if (!this.cadenceProjet) {
      Swal.fire({
        icon: 'warning',
        title: 'Vérification requise',
        text: 'Vérifiez d\'abord le numero Cadence avant de créer le projet'
      });
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      Swal.fire({
        icon: 'warning',
        title: 'Attention',
        text: 'Veuillez remplir correctement tous les champs obligatoires'
      });
      return;
    }

    const raw = this.form.getRawValue();

    const payload: ProjetRequest = {
      numeroCadence: raw.numeroCadence,
      nomProjet: raw.nomProjet,
      description: raw.description,
      statut: raw.statut,
      idTypeProjet: Number(raw.idTypeProjet),
      nomClient: raw.nomClient,
    
      adresseClient: raw.adresseClient,
      emailClient: raw.emailClient,
      telephoneClient: raw.telephoneClient,
      dateFin: raw.dateFin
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
          text: err?.error?.message ?? 'Erreur lors de l\'ajout du projet'
        });
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/projet']);
  }
}