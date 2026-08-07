import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { Client } from '@stomp/stompjs';
import { BehaviorSubject, Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import SockJS from 'sockjs-client';


export interface NotificationDTO {
  id: number;
  message: string;
  senderNom: string;
  senderPrenom: string;
  projetId: number;
  projetNom: string;
  messageId: number;
  createdAt: string;
  read: boolean;
}
@Injectable({
  providedIn: 'root',
})
export class ServiceNotification {
  private apiUrl = `${environment.apiUrl}/notifications`;
  private stompClient!: Client;

  // BehaviorSubject pour le badge de notifs
  private unreadCount$ = new BehaviorSubject<number>(0);
  private notifications$ = new BehaviorSubject<NotificationDTO[]>([]);

  constructor(private http: HttpClient) {}

  // ── Connexion WebSocket ──────────────────────────────────────
  connect(userId: number): void {
    this.stompClient = new Client({
      webSocketFactory: () => new SockJS(`${environment.wsUrl}/ws`),
      reconnectDelay: 5000,
      onConnect: () => {
        // S'abonner aux notifications personnelles
        this.stompClient.subscribe(
          `/user/${userId}/queue/notifications`,
          (msg) => {
            const notif: NotificationDTO = JSON.parse(msg.body);
            const current = this.notifications$.getValue();
            this.notifications$.next([notif, ...current]);
            this.unreadCount$.next(this.unreadCount$.getValue() + 1);
            this.showToast(notif);
          }
        );
      }
    });
    this.stompClient.activate();
  }

  disconnect(): void {
    this.stompClient?.deactivate();
  }

  // ── HTTP ─────────────────────────────────────────────────────
  getUnread(userId: number): Observable<NotificationDTO[]> {
    return this.http.get<NotificationDTO[]>(`${this.apiUrl}/unread/${userId}`);
  }

  markAsRead(id: number): Observable<void> {
    return this.http.patch<void>(`${this.apiUrl}/${id}/read`, {});
  }

  getAllUsers(): Observable<{ id: number; nom: string; prenom: string }[]> {
    return this.http.get<any[]>(`${this.apiUrl}/users`);
  }

  // ── Observables ───────────────────────────────────────────────
  getUnreadCount$(): Observable<number> { return this.unreadCount$.asObservable(); }
  getNotifications$(): Observable<NotificationDTO[]> { return this.notifications$.asObservable(); }

  setUnreadCount(n: number): void { this.unreadCount$.next(n); }

  // ── Toast simple ─────────────────────────────────────────────
  private showToast(notif: NotificationDTO): void {
    // Utilise l'API Notification du navigateur si autorisée
    if (Notification.permission === 'granted') {
      new Notification(`📣 Vous avez été mentionné`, { body: notif.message });
    }
  }

}
