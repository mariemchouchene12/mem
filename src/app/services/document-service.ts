import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DocumentModel, DocumentModeleDTO } from '../models/document.model';
import { DocumentHistoryModel } from '../models/document-history.model';
import { DocumentVersionModel } from '../models/document-version.model';

@Injectable({
  providedIn: 'root',
})
export class DocumentService {private documentApi = `${environment.apiUrl}/documents`;
  private versionApi = `${environment.apiUrl}/document-versions`;

  constructor(private http: HttpClient) {}

 
 createDocumentWithFirstVersion(
  idPhase: number,
  documentModeleId: number,
  file: File,
  commentaire: string
): Observable<DocumentModel> {

  const formData = new FormData();

  formData.append('file', file);
  formData.append('commentaire', commentaire);
  formData.append('documentModeleId', documentModeleId.toString());

  return this.http.post<DocumentModel>(
    `${this.versionApi}/phase/${idPhase}/create`,
    formData
  );
}
getDocumentsByPhase(idPhase: number): Observable<DocumentModel[]> {
  return this.http.get<DocumentModel[]>(
    `${this.documentApi}/phase/${idPhase}`
  );
}

deleteDocument(idDocument: number): Observable<any> {
  return this.http.delete(
    `${this.documentApi}/${idDocument}`,
    { responseType: 'text' }  
  );
}


  downloadDocument(idDocument: number): Observable<Blob> {
    return this.http.get(`${this.documentApi}/download/${idDocument}`, {
      responseType: 'blob',
    });
  }

  updateStatut(idDocument: number, statut: 'REFUSE' | 'VALIDE' | 'ARCHIVE') {
    return this.http.put<DocumentModel>(
      `${this.documentApi}/${idDocument}/statut?statut=${statut}`,
      {}
    );
  }

  // Versions
  getVersionsByDocument(idDocument: number): Observable<DocumentVersionModel[]> {
    return this.http.get<DocumentVersionModel[]>(
      `${this.versionApi}/${idDocument}/all`
    );
  }

  uploadNewVersion(
    idDocument: number,
    file: File,
    commentaire: string
  ): Observable<DocumentVersionModel> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('commentaire', commentaire);

    return this.http.post<DocumentVersionModel>(
      `${this.versionApi}/${idDocument}/upload`,
      formData
    );
  }

  validateVersion(idVersion: number): Observable<DocumentVersionModel> {
    return this.http.put<DocumentVersionModel>(
      `${this.versionApi}/${idVersion}/validate`,
      {}
    );
  }

  archiveVersion(idVersion: number): Observable<DocumentVersionModel> {
    return this.http.put<DocumentVersionModel>(
      `${this.versionApi}/${idVersion}/archive`,
      {}
    );
  }

  refuseVersion(idVersion: number, motif: string): Observable<DocumentVersionModel> {
    return this.http.put<DocumentVersionModel>(
      `${this.versionApi}/${idVersion}/refuse?motif=${encodeURIComponent(motif)}`,
      {}
    );
  }

deleteVersion(idVersion: number): Observable<any> {
  return this.http.delete(
    `${this.versionApi}/${idVersion}`,
    { responseType: 'text' }
  );
}

  downloadVersion(idVersion: number): Observable<Blob> {
    return this.http.get(`${this.versionApi}/download/${idVersion}`, {
      responseType: 'blob',
    });
  }

  getHistoryByDocument(idDocument: number): Observable<DocumentHistoryModel[]> {
    return this.http.get<DocumentHistoryModel[]>(
      `${this.versionApi}/${idDocument}/history`
    );
  }

  getValidatedVersion(idDocument: number): Observable<DocumentVersionModel> {
    return this.http.get<DocumentVersionModel>(
      `${this.versionApi}/${idDocument}/validated`
    );
  }


getDocumentsModeleByProjetPhase(idProjetPhase: number): Observable<string[]> {
  return this.http.get<string[]>(
    `${environment.apiUrl}/projets/projet-phases/${idProjetPhase}/documents`
  );
}
getDocumentsGrouped(idPhase: number): Observable<DocumentModeleDTO[]> {
  return this.http.get<DocumentModeleDTO[]>(
    `${environment.apiUrl}/admin/types-projet/projet-phases/${idPhase}/documents-grouped`
  );
}
// getValidatedDocuments(idModele: number) {
//   return this.http.get<any>(
//     `${environment.apiUrl}/admin/types-projet/${idModele}/validated-documents`
//   );
// }
getValidatedDocuments(idModele: number, idProjetPhase: number) {
  return this.http.get<any>(
    `${environment.apiUrl}/admin/types-projet/${idModele}/validated-documents?idProjetPhase=${idProjetPhase}`
  );
}

downloadChatFile(idDocument: number, displayName: string): void {
  this.http.get(
    `${environment.apiUrl}/chat/files/by-document/${idDocument}`,
    { responseType: 'blob' }
  ).subscribe({
    next: (blob) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = displayName;
      a.click();
      URL.revokeObjectURL(url);
    },
    error: () => alert('Erreur téléchargement fichier chat')
  });
}

getDocumentById(id: number) {
  return this.http.get<DocumentModel>(
    `${this.documentApi}/${id}`
  );
}
getDocumentImageBlob(idDocument: number): Observable<Blob> {
  return this.http.get(
    `${this.documentApi}/${idDocument}/image`,
    { responseType: 'blob' }
  );
}
}