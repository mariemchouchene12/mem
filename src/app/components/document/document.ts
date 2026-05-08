import { CommonModule } from '@angular/common';
import { Component, inject, Input, OnInit, OnChanges, SimpleChanges , OnDestroy, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DocumentService } from '../../services/document-service';
import { ActivatedRoute } from '@angular/router';
import { DocumentModel, DocumentModeleDTO } from '../../models/document.model';
import { finalize } from 'rxjs';
import { DocumentVersion } from '../document-version/document-version';
import { AuthService, User } from '../../services/auth.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-document',
  imports: [CommonModule, FormsModule , DocumentVersion],
  standalone: true,
  templateUrl: './document.html',
  styleUrl: './document.css',
})
export class Document  {
 @Input() isBlocked: boolean = false;
   private documentService = inject(DocumentService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef); // ← ajouter

  @Output() documentAdded = new EventEmitter<void>();

  userRole: string = '';

  isBureauEtude(): boolean { return this.userRole === 'BUREAU_ETUDE'; }
  canViewDocuments(): boolean { return this.userRole === 'PLANIFICATEUR' || this.userRole === 'BUREAU_ETUDE'; }
  isNotPlanificateur(): boolean { return this.userRole !== 'PLANIFICATEUR'; }
  isPlanificateur(): boolean { return this.userRole === 'PLANIFICATEUR'; }
  isOtherUser(): boolean { return this.userRole !== 'BUREAU_ETUDE' && this.userRole !== 'PLANIFICATEUR'; }

  private _phaseId?: number;
  selectedBureauTab: 'validated' | 'all' = 'validated';

  selectBureauTab(tab: 'validated' | 'all'): void {
    this.selectedBureauTab = tab;
  }

  @Input()
  set phaseId(value: number | undefined) {
    if (value && value !== this._phaseId) {
      this._phaseId = value;
      // ✅ attendre que le rôle soit chargé avant de charger les documents
      this.loadUserThenDocuments();
    }
  }

  get phaseId(): number | undefined {
    return this._phaseId;
  }

  documentsModele: DocumentModeleDTO[] = [];
  filteredDocuments: DocumentModel[] = [];
  validatedDocuments: any[] = [];

  selectedDocIndex = 0;
  selectedModeleId!: number;
  selectedFile: File | null = null;
  commentaire = '';
  uploading = false;
  errorMsg = '';
  successMsg = '';
  selectedDocumentId?: number;

  ngOnInit(): void {
    // ✅ plus besoin de loadUser() séparé ici
  }

  // ✅ NOUVEAU : charger le rôle D'ABORD, puis les documents
  loadUserThenDocuments(): void {
    this.authService.getCurrentUser().subscribe({
      next: (user: User) => {
        this.userRole = user.role;
        this.cdr.detectChanges(); // forcer mise à jour du rôle
        this.loadDocumentsModele(); // charger documents APRÈS avoir le rôle
      },
      error: () => {
        this.userRole = '';
        this.loadDocumentsModele();
      }
    });
  }

  loadDocumentsModele(): void {
    if (!this.phaseId) return;

    this.documentService.getDocumentsGrouped(this.phaseId)
      .subscribe({
        next: (data) => {
          this.documentsModele = (data ?? []).map(g => ({
            ...g,
            documents: g.documents ?? []
          }));

          if (this.documentsModele.length > 0) {
            this.selectDocTab(0);
          } else {
            this.filteredDocuments = [];
          }

          this.cdr.detectChanges(); // ← forcer re-rendu
        },
        error: (err) => {
          console.error('ERREUR API DOCUMENTS =', err);
          this.errorMsg = 'Erreur chargement documents';
          this.cdr.detectChanges();
        }
      });
  }

  loadValidatedDocuments(): void {
    if (!this.selectedModeleId) return;

    this.documentService.getValidatedDocuments(this.selectedModeleId)
      .subscribe({
        next: (data) => {
          this.validatedDocuments = data.documents || [];
          this.cdr.detectChanges(); // ← forcer re-rendu
        },
        error: () => this.errorMsg = 'Erreur chargement documents validés'
      });
  }

  selectDocTab(index: number): void {
    this.selectedDocIndex = index;

    const selected = this.documentsModele[index];
    if (!selected) return;

    this.selectedModeleId = selected.id;

    let docs = selected.documents ?? [];

    if (!this.canViewDocuments()) {
      docs = docs.filter(d =>
        d.statut === 'VALIDE' ||
        d.statutDerniereVersion === 'VALIDE'
      );
    }

    this.filteredDocuments = [...docs];
    this.loadValidatedDocuments();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.selectedFile = input.files[0];
    }
  }

  createDocument(): void {
    if (this.userRole !== 'BUREAU_ETUDE') {
      this.errorMsg = 'Accès refusé';
      return;
    }

    if (!this.phaseId || !this.selectedFile || !this.commentaire.trim() || !this.selectedModeleId) {
      this.errorMsg = 'Champs manquants';
      return;
    }

    Swal.fire({
      title: 'Créer ce document ?',
      text: 'Voulez-vous vraiment créer ce document ?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Oui',
      cancelButtonText: 'Non',
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33'
    }).then((result) => {
      if (!result.isConfirmed) return;

      this.uploading = true;

      this.documentService
        .createDocumentWithFirstVersion(
          this.phaseId!,
          this.selectedModeleId,
          this.selectedFile!,
          this.commentaire
        )
        .pipe(finalize(() => this.uploading = false))
        .subscribe({
          next: () => {
            this.successMsg = '';
            this.errorMsg = '';

            Swal.fire({
              icon: 'success',
              title: 'Succès',
              text: 'Document créé avec succès',
              timer: 2000,
              showConfirmButton: false
            });

            this.selectedFile = null;
            this.commentaire = '';
            this.loadDocumentsModele();
            this.documentAdded.emit();
          },
          error: () => {
            Swal.fire({ icon: 'error', title: 'Erreur', text: "Erreur lors de l'upload" });
          }
        });
    });
  }

  selectDocument(id: number): void {
    this.selectedDocumentId = id;
  }

  downloadDocument(doc: DocumentModel): void {
    this.documentService.downloadDocument(doc.idDocument)
      .subscribe(blob => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.nomDocument;
        a.click();
        window.URL.revokeObjectURL(url);
      });
  }

  deleteDocument(id: number): void {
    Swal.fire({
      title: 'Supprimer ce document ?',
      text: 'Cette action est irréversible',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui',
      cancelButtonText: 'Non',
      confirmButtonColor: '#d33'
    }).then(result => {
      if (!result.isConfirmed) return;

      this.documentService.deleteDocument(id)
        .subscribe({
          next: () => {
            Swal.fire('Supprimé!', 'Document supprimé avec succès', 'success');
            this.loadDocumentsModele();
          },
          error: (err) => {
            Swal.fire('Erreur', err?.error?.message || 'Suppression échouée', 'error');
          }
        });
    });
  }

  trackByDocumentId(_: number, doc: DocumentModel): number {
    return doc.idDocument;
  }

  getLastVersion(doc: any): number | null {
    if (!doc?.versions?.length) return null;
    return doc.versions
      .sort((a: any, b: any) => b.numeroVersion - a.numeroVersion)[0]
      ?.numeroVersion;
  }

  getValidatedUser(doc: any): string {
    if (!doc?.versions?.length) return '-';
    const lastValidated = doc.versions
      .filter((v: any) => v.statut === 'VALIDE')
      .sort((a: any, b: any) =>
        new Date(b.dateValidation).getTime() - new Date(a.dateValidation).getTime()
      )[0];
    return lastValidated?.valideePar || '-';
  }
}