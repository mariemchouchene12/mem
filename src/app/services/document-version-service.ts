
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { DocumentHistoryModel } from '../models/document-history.model';
import { environment } from '../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { DocumentVersionModel } from '../models/document-version.model';

@Injectable({
  providedIn: 'root',
})
export class DocumentVersionService {
  private apiUrl = `${environment.apiUrl}/document-versions`;

  constructor(private http: HttpClient) {}

  getVersionsByDocument(idDocument: number): Observable<DocumentVersionModel[]> {
    return this.http.get<DocumentVersionModel[]>(`${this.apiUrl}/${idDocument}/all`);
  }

  getValidatedVersion(idDocument: number): Observable<DocumentVersionModel> {
    return this.http.get<DocumentVersionModel>(`${this.apiUrl}/${idDocument}/validated`);
  }

  getHistoryByDocument(idDocument: number): Observable<DocumentHistoryModel[]> {
    return this.http.get<DocumentHistoryModel[]>(`${this.apiUrl}/${idDocument}/history`);
  }

  uploadNewVersion(idDocument: number, file: File, commentaire: string): Observable<DocumentVersionModel> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('commentaire', commentaire);

    return this.http.post<DocumentVersionModel>(
      `${this.apiUrl}/${idDocument}/upload`,
      formData
    );
  }

  validateVersion(idVersion: number): Observable<DocumentVersionModel> {
    return this.http.put<DocumentVersionModel>(
      `${this.apiUrl}/${idVersion}/validate`,
      {}
    );
  }

  archiveVersion(idVersion: number): Observable<DocumentVersionModel> {
    return this.http.put<DocumentVersionModel>(
      `${this.apiUrl}/${idVersion}/archive`,
      {}
    );
  }

  refuseVersion(idVersion: number, motif: string): Observable<DocumentVersionModel> {
    return this.http.put<DocumentVersionModel>(
      `${this.apiUrl}/${idVersion}/refuse?motif=${encodeURIComponent(motif)}`,
      {}
    );
  }

  downloadVersion(idVersion: number): Observable<Blob> {
    return this.http.get(
      `${this.apiUrl}/download/${idVersion}`,
      { responseType: 'blob' }
    );
  }

  deleteVersion(idVersion: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${idVersion}`);
  }
}
