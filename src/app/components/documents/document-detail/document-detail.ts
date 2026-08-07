import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DocumentService } from '../../../services/document-service';
import { DocumentModel, DocumentModeleDTO } from '../../../models/document.model';
import { DocumentVersionModel } from '../../../models/document-version.model';
import { DocumentHistoryModel } from '../../../models/document-history.model';
import { CommonModule } from '@angular/common';
import { Sidebar } from '../../sidebar/sidebar';
@Component({
  selector: 'app-document-detail',
  standalone: true,
  imports: [CommonModule, Sidebar],
  templateUrl: './document-detail.html',
  styleUrl: './document-detail.css',
})
export class DocumentDetail {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private documentService = inject(DocumentService);
  private cdr = inject(ChangeDetectorRef);

  documentId!: number;
  document: any = null;
  versions: any[] = [];
  history: any[] = [];
  loading = false;

  imageUrl: string | null = null;
  imageError = false;

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      this.documentId = Number(params.get('id'));
      if (!this.documentId) return;
      this.loadAll();
    });
  }

  // ================= LOAD ALL =================
  loadAll() {
    this.loading = true;
    this.document = null;
    this.versions = [];
    this.history = [];
    this.imageUrl = null;
    this.imageError = false;

    // ✅ DOCUMENT
    this.documentService.getDocumentById(this.documentId).subscribe({
      next: (doc) => {
        this.document = doc;

        // ✅ si IMAGE → charger blob
        if (doc.type === 'IMAGE') {
          this.loadImageBlob();
        }

        this.cdr.detectChanges();
      },
      error: () => {
        this.document = null;
        this.cdr.detectChanges();
      }
    });

    // ✅ VERSIONS
    this.documentService.getVersionsByDocument(this.documentId).subscribe({
      next: (data) => {
        this.versions = data || [];
        this.cdr.detectChanges();
      },
      error: () => {
        this.versions = [];
        this.cdr.detectChanges();
      }
    });

    // ✅ HISTORY
    this.documentService.getHistoryByDocument(this.documentId).subscribe({
      next: (data) => {
        this.history = data || [];
      },
      complete: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // ================= LOAD IMAGE BLOB =================
  loadImageBlob(): void {
    this.documentService.getDocumentImageBlob(this.documentId).subscribe({
      next: (blob) => {
        this.imageUrl = URL.createObjectURL(blob);
        this.cdr.detectChanges();
      },
      error: () => {
        this.imageError = true;
        this.cdr.detectChanges();
      }
    });
  }

  // ================= DOWNLOAD =================
  downloadVersion(v: any) {
    this.documentService.downloadVersion(v.idVersion).subscribe(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = v.fileName;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  goBack() {
    this.router.navigate(['/documents']);
  }
}