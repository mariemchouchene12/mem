import { Injectable } from '@angular/core';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { Subject } from 'rxjs';
import { environment } from '../../environments/environment.development';
@Injectable({
  providedIn: 'root',
})
export class Websocket {
  
   private stompClient!: Client;

  private notificationSubject = new Subject<any>();
  notifications$ = this.notificationSubject.asObservable();

  connect(userId: number): void {

    this.stompClient = new Client({
      webSocketFactory: () => new SockJS(`${environment.wsUrl}/ws`),
      reconnectDelay: 5000,
    });

    this.stompClient.onConnect = () => {

      console.log('✅ WebSocket connected');

      // 🔥 IMPORTANT: user queue correct
      this.stompClient.subscribe(
        `/user/${userId}/queue/notifications`,
        (message) => {
          const notif = JSON.parse(message.body);
          this.notificationSubject.next(notif);
        }
      );
    };

    this.stompClient.activate();
  }

  disconnect(): void {
    if (this.stompClient) {
      this.stompClient.deactivate();
    }
  }
}
