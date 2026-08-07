import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Projet, ProjetListDto, ProjetRequest, TypeProjet } from '../models/projet.model';
import { Phase } from '../models/phase.model';
import { DocumentModeleDTO } from '../models/document.model';



@Injectable({
  providedIn: 'root',
})
export class ProjetService {
private apiUrl = `${environment.apiUrl}/projets`;
  private typeProjetUrl = `${environment.apiUrl}/admin/types-projet`;

  constructor(private http: HttpClient) {}

  getAllProjets(): Observable<ProjetListDto[]> {
    return this.http.get<ProjetListDto[]>(`${this.apiUrl}/all`);
  }

  addProjet(payload: ProjetRequest): Observable<Projet> {
    return this.http.post<Projet>(`${this.apiUrl}/add`, payload);
  }

  deleteProjet(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      responseType: 'text'
    });
  }

  getProjetById(id: number): Observable<Projet> {
    return this.http.get<Projet>(`${this.apiUrl}/${id}`);
  }

 getPhasesByProjet(id: number): Observable<Phase[]> {
  return this.http.get<Phase[]>(`${this.apiUrl}/${id}/phases`);
}

  

  updatePhaseStatut(
    idProjet: number,
    idPhase: number,
    statut: Phase['statut']
  ): Observable<Phase> {
    return this.http.put<Phase>(
      `${this.apiUrl}/${idProjet}/phases/${idPhase}/statut`,
      null,
      { params: { statut } }
    );
  }

 refreshPhaseStatut(idProjet: number, idPhase: number): Observable<Phase> {
  return this.http.put<Phase>(
    `${this.apiUrl}/${idProjet}/phases/${idPhase}/refresh-statut`,
    null
  );
}

// AJOUTER ça
  addTypeProjet(data: any): Observable<any> {
    return this.http.post(this.typeProjetUrl, data);
  }

  getTypesProjet(): Observable<any> {
    return this.http.get(this.typeProjetUrl);
  }

getDocumentsModeleByProjetPhase(idProjetPhase: number): Observable<string[]> {
  return this.http.get<string[]>(
    `${environment.apiUrl}/projets/projet-phases/${idProjetPhase}/documents`
  );
}
getTypeProjetById(id: number): Observable<any> {
  return this.http.get(`${this.typeProjetUrl}/${id}`);
}

getDocumentsGroupedByModele(idPhase: number) {
  return this.http.get<any[]>(
    `/api/v1/admin/types-projet/phases/${idPhase}/documents-grouped`
  );
}

addPhase(idTypeProjet: number, data: any): Observable<any> {
  return this.http.post(`${this.typeProjetUrl}/${idTypeProjet}/phases`, data);
}

addDocument(idPhase: number, nomDocument: string): Observable<any> {
  return this.http.post(`${this.typeProjetUrl}/phases/${idPhase}/documents`, {
    nomDocument
  });
}
getDocumentsGrouped(idPhase: number): Observable<DocumentModeleDTO[]> {
  return this.http.get<DocumentModeleDTO[]>(
    `${environment.apiUrl}/admin/types-projet/phases/${idPhase}/documents-grouped`
  );
}

deletePhase(idPhase: number): Observable<any> {
  return this.http.delete(`${this.typeProjetUrl}/phases/${idPhase}`);
}
deleteDocumentModele(id: number): Observable<any> {
  return this.http.delete(
    `${this.typeProjetUrl}/documents-modele/${id}`
  );
}

updateProjet(id: number, payload: ProjetRequest): Observable<Projet> {
  return this.http.put<Projet>(`${this.apiUrl}/${id}`, payload);
}

searchProjets(term: string): Observable<ProjetListDto[]> {
  return this.http.get<ProjetListDto[]>(`${this.apiUrl}/search`, {
    params: { q: term ?? '' }
  });
}
deleteTypeProjet(id: number): Observable<any> {
  return this.http.delete(`${this.typeProjetUrl}/${id}`);
}

updateTypeProjetLibelle(id: number, libelle: string): Observable<any> {
  return this.http.put(`${this.typeProjetUrl}/${id}`, { libelle });
}

updatePhaseNom(idPhase: number, nomPhase: string): Observable<any> {
  return this.http.put(`${this.typeProjetUrl}/phases/${idPhase}`, { nomPhase });
}

updateDocumentModeleNom(idDocumentModele: number, nomDocument: string): Observable<any> {
  return this.http.put(`${this.typeProjetUrl}/documents-modele/${idDocumentModele}`, { nomDocument });
}
}

