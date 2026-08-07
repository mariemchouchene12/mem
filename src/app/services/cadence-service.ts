import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { HttpClient, HttpParams } from '@angular/common/http';
import { catchError, Observable, of } from 'rxjs';


 
export interface CadenceFilter {
  table: string;
  field: string;
  operateur: string;
  valeur: string;
  isreferencingtable: boolean;
}
 
export interface CadenceResult {
  data: Record<string, any>[];
  total: number;
  connected: boolean;
  table?: string;
  error?: string;
}
 
export interface CadenceStatus {
  connected: boolean;
  message: string;
}
@Injectable({
  providedIn: 'root',
})
export class CadenceService {
  
  private api = `${environment.apiUrl}/cadence`;
 
  constructor(private http: HttpClient) {}
 
  // Status
  checkStatus(): Observable<CadenceStatus> {
    return this.http.get<CadenceStatus>(`${this.api}/status`).pipe(
      catchError(() => of({ connected: false, message: 'Cadence ERP non accessible' }))
    );
  }
 
  // Requête générique: n'importe quelle table + filtres
  query(table: string, filters: CadenceFilter[] = [], limit = 50): Observable<CadenceResult> {
    return this.http.post<CadenceResult>(`${this.api}/query`, { table, limit, filters }).pipe(
      catchError(() => of({ data: [], total: 0, connected: false }))
    );
  }
 
  // Toute une table sans filtre
  getTable(table: string, limit = 50): Observable<CadenceResult> {
    return this.http.get<CadenceResult>(`${this.api}/table/${table}`, {
      params: new HttpParams().set('limit', limit)
    }).pipe(
      catchError(() => of({ data: [], total: 0, connected: false }))
    );
  }
 
  // Filtre simple sur un champ
  filterTable(table: string, field: string, value: string, op = '=', limit = 50): Observable<CadenceResult> {
    const params = new HttpParams()
      .set('field', field).set('op', op).set('value', value).set('limit', limit);
    return this.http.get<CadenceResult>(`${this.api}/table/${table}/filter`, { params }).pipe(
      catchError(() => of({ data: [], total: 0, connected: false }))
    );
  }
 
  // Données d'une table par REF_MANUELLE du projet
  getByProjet(projetRef: string, table: string, limit = 50): Observable<CadenceResult> {
    return this.http.get<CadenceResult>(`${this.api}/projet/${projetRef}/table/${table}`, {
      params: new HttpParams().set('limit', limit)
    }).pipe(
      catchError(() => of({ data: [], total: 0, connected: false }))
    );
  }
  
  getDistinctValues(table: string, field: string, limit = 200): Observable<string[]> {
  const params = new HttpParams().set('field', field).set('limit', limit);
  return this.http.get<string[]>(`${this.api}/table/${table}/distinct`, { params }).pipe(
    catchError(() => of([]))
  );
}
}
