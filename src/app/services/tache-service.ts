import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { Observable } from 'rxjs';

import { HttpClient } from '@angular/common/http';
import { Tache } from '../models/taches.model';
@Injectable({
  providedIn: 'root',
})
export class TacheService {
   private apiUrl = `${environment.apiUrl}/taches`;

  constructor(private http: HttpClient) {}

  getTachesByPhase(idPhase: number): Observable<Tache[]> {
    return this.http.get<Tache[]>(`${this.apiUrl}/phase/${idPhase}`);
  }

  createTache(idPhase: number, idUser: number, tache: Tache): Observable<Tache> {
    return this.http.post<Tache>(
      `${this.apiUrl}/create?idPhase=${idPhase}&idUser=${idUser}`,
      tache
    );
  }

  updateTache(id: number, tache: Tache): Observable<Tache> {
    return this.http.put<Tache>(`${this.apiUrl}/${id}`, tache);
  }

  deleteTache(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  updateStatut(id: number, statut: string) {
  return this.http.put<Tache>(
    `${this.apiUrl}/${id}/statut?statut=${statut}`,
    {}
  );
}
}

