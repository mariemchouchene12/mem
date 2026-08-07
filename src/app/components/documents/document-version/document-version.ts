import { ChangeDetectorRef, Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { DocumentVersionModel } from '../../../models/document-version.model';
import { DocumentHistoryModel } from '../../../models/document-history.model';
import { DocumentVersionService } from '../../../services/document-version-service';
import { finalize } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DocumentService } from '../../../services/document-service';
import Swal from 'sweetalert2';
import { AuthService } from '../../../services/auth.service';
@Component({
  selector: 'app-document-version',
  standalone: true,
  imports: [CommonModule ,FormsModule],
  templateUrl: './document-version.html',
  styleUrl: './document-version.css',
})
export class DocumentVersion {
 private documentService = inject(DocumentService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);
  @Input() canAddVersion: boolean = false;

  @Output() versionChanged = new EventEmitter<void>();

  // ================= ROLE =================
  userRole: string | null = null;

  ngOnInit(): void {
    this.userRole = this.authService.getUserRole();
  }

  canUploadVersion(): boolean {
  return (
    this.userRole === 'BUREAU_ETUDE' ||
    this.userRole === 'PLANIFICATEUR' ||
    this.userRole === 'ADMIN'
  );
}


  isBE(): boolean {
    return this.userRole === 'BUREAU_ETUDE';
  }

 isPlanificateur(): boolean {
  return (
    this.userRole === 'PLANIFICATEUR' ||
    this.userRole === 'ADMIN'
  );
}

  isNormalUser(): boolean {
    return !this.isBE() && !this.isPlanificateur();
  }
  
canManage(): boolean {
  return (
    this.userRole === 'PLANIFICATEUR' ||
    this.userRole === 'ADMIN'
  );
}
  // ================= INPUT =================
  private _documentId?: number;

  @Input()
  set documentId(value: number | undefined) {
    if (value && value !== this._documentId) {
      this._documentId = value;
      this.loadVersions();
      this.loadHistory();
    }
  }

  get documentId(): number | undefined {
    return this._documentId;
  }

  // ================= DATA =================
  versions: DocumentVersionModel[] = [];
  history: DocumentHistoryModel[] = [];

  selectedFile: File | null = null;
  commentaire = '';

  loading = false;
  uploading = false;

  errorMsg = '';
  successMsg = '';
  showUploadModal = false;

  // ================= LOAD VERSIONS =================
  loadVersions(): void {
    if (!this.documentId) return;

    this.loading = true;
    this.errorMsg = '';

    this.documentService.getVersionsByDocument(this.documentId)
      .pipe(finalize(() => {
        this.loading = false;
        this.cdr.detectChanges();
      }))
      .subscribe({
        next: (data) => {
          const all = data ?? [];

          this.versions = this.isNormalUser()
            ? all.filter(v => v.statut === 'VALIDE')
            : [...all];

          this.cdr.detectChanges();
        },
        error: () => {
          this.errorMsg = 'Erreur chargement versions';
          this.cdr.detectChanges();
        }
      });
  }

  // ================= LOAD HISTORY =================
  loadHistory(): void {
    if (!this.documentId) return;

    this.documentService.getHistoryByDocument(this.documentId)
      .subscribe({
        next: (data) => {
          this.history = [...(data ?? [])];
          this.cdr.detectChanges();
        },
        error: () => {
          this.history = [];
          this.cdr.detectChanges();
        }
      });
  }

  // ================= UPLOAD =================
  openUploadModal(): void {
    if (!this.canUploadVersion()) return;
    this.showUploadModal = true;
    this.cdr.detectChanges();
  }

  closeUploadModal(): void {
    this.showUploadModal = false;
    this.selectedFile = null;
    this.commentaire = '';
    this.cdr.detectChanges();

    setTimeout(() => {
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      if (input) input.value = '';
    }, 0);
  }

  onFileSelected(event: any): void {
    this.selectedFile = event.target.files[0] ?? null;
  }

 uploadVersion(): void {
  if (!this.documentId || !this.selectedFile) return;

  Swal.fire({
    title: 'Ajouter cette version ?',
    text: 'Voulez-vous vraiment uploader cette nouvelle version ?',
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Oui',
    cancelButtonText: 'Non',
    confirmButtonColor: '#3085d6',
    cancelButtonColor: '#d33'
  }).then((result) => {
    if (!result.isConfirmed) return;

    this.uploading = true;
    this.errorMsg = '';
    this.successMsg = '';
    this.cdr.detectChanges();

    this.documentService.uploadNewVersion(
      this.documentId!,
      this.selectedFile!,
      this.commentaire
    )
    .pipe(finalize(() => {
      this.uploading = false;
      this.cdr.detectChanges();
    }))
    .subscribe({
      next: () => {

        // ✅ 1. fermer modal immédiatement
        this.showUploadModal = false;
        this.selectedFile = null;
        this.commentaire = '';
        this.cdr.detectChanges();

        // ✅ 2. vider input file
        setTimeout(() => {
          const input = document.querySelector('input[type="file"]') as HTMLInputElement;
          if (input) input.value = '';
        }, 0);

        // ✅ 3. recharger après fermeture visuelle
        setTimeout(() => {
          this.loadVersions();
          this.loadHistory();
          this.versionChanged.emit();
        }, 100);

        // ✅ 4. success alert
        Swal.fire({
          icon: 'success',
          title: 'Succès',
          text: 'Version ajoutée avec succès',
          timer: 1500,
          showConfirmButton: false
        });
      },

      error: () => {
        Swal.fire({
          icon: 'error',
          title: 'Erreur',
          text: 'Erreur lors de l’upload'
        });
      }
    });
  });
}

  // ================= VALIDATE =================
  validateVersion(v: DocumentVersionModel): void {
    if (!this.canManage()) return;

    Swal.fire({
      title: 'Valider cette version ?',
      text: 'Voulez-vous vraiment valider cette version ?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Oui, valider',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#28a745',
      cancelButtonColor: '#d33'
    }).then((result) => {
      if (!result.isConfirmed) return;

      this.documentService.validateVersion(v.idVersion).subscribe({
        next: () => {
          this.versions = this.versions.map(item =>
            item.idVersion === v.idVersion
              ? {
                  ...item,
                  statut: 'VALIDE',
                  dateValidation: new Date().toISOString()
                }
              : item
          );

          this.loadHistory();
          this.versionChanged.emit();
          this.cdr.detectChanges();

          Swal.fire({
            icon: 'success',
            title: 'Validée',
            text: 'La version a été validée avec succès',
            timer: 1500,
            showConfirmButton: false
          });
        },
        error: () => {
          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Impossible de valider la version'
          });
        }
      });
    });
  }

  // ================= ARCHIVE =================
  archiveVersion(v: DocumentVersionModel): void {
    if (!this.canManage()) return;

    Swal.fire({
      title: 'Archiver cette version ?',
      text: 'Voulez-vous vraiment archiver cette version ?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Oui, archiver',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#f39c12',
      cancelButtonColor: '#d33'
    }).then((result) => {
      if (!result.isConfirmed) return;

      this.documentService.archiveVersion(v.idVersion).subscribe({
        next: () => {
          this.versions = this.versions.map(item =>
            item.idVersion === v.idVersion
              ? { ...item, statut: 'ARCHIVE' }
              : item
          );

          this.loadHistory();
          this.versionChanged.emit();
          this.cdr.detectChanges();

          Swal.fire({
            icon: 'success',
            title: 'Archivée',
            text: 'La version a été archivée',
            timer: 1500,
            showConfirmButton: false
          });
        },
        error: () => {
          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Impossible d’archiver la version'
          });
        }
      });
    });
  }

  // ================= REFUSE =================
  refuseVersion(v: DocumentVersionModel): void {
    if (!this.canManage()) return;

    Swal.fire({
      title: 'Refuser cette version ?',
      input: 'text',
      inputLabel: 'Motif de refus',
      inputPlaceholder: 'Saisir le motif...',
      showCancelButton: true,
      confirmButtonText: 'Refuser',
      cancelButtonText: 'Annuler',
      confirmButtonColor: '#dc3545',
      inputValidator: (value) => {
        if (!value) return 'Le motif est obligatoire';
        return null;
      }
    }).then((result) => {
      if (!result.isConfirmed || !result.value) return;

      this.documentService.refuseVersion(v.idVersion, result.value).subscribe({
        next: () => {
          this.versions = this.versions.map(item =>
            item.idVersion === v.idVersion
              ? { ...item, statut: 'REFUSE' }
              : item
          );

          this.loadHistory();
          this.versionChanged.emit();
          this.cdr.detectChanges();

          Swal.fire({
            icon: 'success',
            title: 'Refusée',
            text: 'La version a été refusée',
            timer: 1500,
            showConfirmButton: false
          });
        },
        error: () => {
          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Impossible de refuser la version'
          });
        }
      });
    });
  }

  // ================= DOWNLOAD =================
  downloadVersion(v: DocumentVersionModel): void {
    this.documentService.downloadVersion(v.idVersion).subscribe(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = v.fileName;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // ================= UI =================
  getStatusClass(status: string): string {
    return {
      VALIDE: 'status-valide',
      REFUSE: 'status-refuse',
      ARCHIVE: 'status-archive'
    }[status] || '';
  }

  trackByVersionId(index: number, v: DocumentVersionModel): number {
    return v.idVersion;
  }

  trackByHistoryId(index: number, h: DocumentHistoryModel): number {
    return h.idHistorique;
  }

  // ================= DELETE =================
deleteVersion(v: DocumentVersionModel): void {
  if (!this.canManage()) return;

  Swal.fire({
    title: 'Supprimer cette version ?',
    text: `Voulez-vous vraiment supprimer la version V${v.numeroVersion} ?`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Oui, supprimer',
    cancelButtonText: 'Annuler',
    confirmButtonColor: '#d33',
    cancelButtonColor: '#6c757d'
  }).then((result) => {
    if (!result.isConfirmed) return;

    this.documentService.deleteVersion(v.idVersion).subscribe({
      next: () => {
        // ✅ retirer مباشرة من UI
        this.versions = this.versions.filter(item => item.idVersion !== v.idVersion);

        // ✅ reload history
        this.loadHistory();

        // ✅ notify parent
        this.versionChanged.emit();

        this.cdr.detectChanges();

        Swal.fire({
          icon: 'success',
          title: 'Supprimée',
          text: `La version V${v.numeroVersion} a été supprimée`,
          timer: 1500,
          showConfirmButton: false
        });
      },
     error: (err) => {
  console.error('DELETE ERROR:', err);

  Swal.fire({
    icon: 'error',
    title: 'Erreur',
    text: err?.error?.message || err.message || 'Impossible de supprimer la version'
  });
}
    });
  });
}
  
}