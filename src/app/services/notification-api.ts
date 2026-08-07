import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { NotificationDTO } from './notification-realtime';

@Injectable({
  providedIn: 'root',
})
export class NotificationApi {
  private url = `${environment.apiUrl}/notifications`;

  constructor(private http: HttpClient) {}
 
  // Charger toutes les notifs au démarrage
  getAll(userId: number): Observable<NotificationDTO[]> {
    return this.http.get<NotificationDTO[]>(`${this.url}/${userId}`);
  }

  // Compter les non lues (pour le badge)
  countUnread(userId: number): Observable<number> {
    return this.http.get<number>(`${this.url}/${userId}/count`);
  }

  // Marquer toutes comme lues
  markAllRead(userId: number): Observable<void> {
    return this.http.put<void>(`${this.url}/${userId}/read-all`, {});
  }

  // Supprimer une notification
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
