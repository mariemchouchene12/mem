import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root',
})
export class ChangeRequestService {
  private apiUrl = `${environment.apiUrl}/change-requests`;

  constructor(private http: HttpClient) {}

  // CREATE (user)
  create(data: any, projetPhaseId: number, userId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/${projetPhaseId}/${userId}`, data);
  }

  // GET ALL (admin/planificateur)
  getAll(): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl);
  }

  // APPROVE
  approve(id: number, adminId: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/approve/${id}/${adminId}`, {});
  }

  // REJECT
  reject(id: number, adminId: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/reject/${id}/${adminId}`, {});
  }

  // CHECK if phase has pending CR
hasPending(projetPhaseId: number): Observable<boolean> {
  return this.http.get<boolean>(
    `${this.apiUrl}/has-pending/${projetPhaseId}`
  );
}

hasPendingForProjet(projetId: number): Observable<boolean> {
  return this.http.get<boolean>(
    `${this.apiUrl}/has-pending-projet/${projetId}`
  );
}


}
