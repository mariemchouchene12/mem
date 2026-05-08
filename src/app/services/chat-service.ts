import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { environment } from '../../environments/environment.development';
import { Client, IMessage } from '@stomp/stompjs';

import { HttpClient } from '@angular/common/http';
import { ChatMessage } from '../models/chat-message.model';


declare var SockJS: any;

@Injectable({
  providedIn: 'root',
})
export class ChatService {
  private apiUrl = environment.apiUrl;
  private baseUrl = environment.apiUrl.replace('/api/v1', '');

  private stompClient!: Client;
  private messageSubject = new Subject<any>();

  constructor(private http: HttpClient) {}

  connect(userId: number): void {
    if (this.stompClient?.active) return;

    this.stompClient = new Client({
      webSocketFactory: () => new SockJS(`${this.baseUrl}/ws`),
      reconnectDelay: 5000,

      onConnect: () => {
        console.log('✅ WebSocket connecté pour user:', userId);

        // IMPORTANT :
        // Avec Spring convertAndSendToUser(...)
        // le client écoute toujours /user/queue/messages
        this.stompClient.subscribe('/user/queue/messages', (message: IMessage) => {
          const body = JSON.parse(message.body);
          console.log('📩 Message reçu:', body);
          this.messageSubject.next(body);
        });
      },

      onStompError: (frame) => {
        console.error('❌ STOMP erreur:', frame);
      },

      onWebSocketError: (error) => {
        console.error('❌ WebSocket erreur:', error);
      }
    });

    this.stompClient.activate();
  }

  isConnected(): boolean {
    return this.stompClient?.connected ?? false;
  }

  disconnect(): void {
    if (this.stompClient?.active) {
      this.stompClient.deactivate();
    }
  }

  sendMessage(senderId: number, receiverId: number, content: string): void {
    if (this.stompClient?.connected) {
      this.publishMessage(senderId, receiverId, content);
    } else {
      console.warn('⚠️ WebSocket non connecté, retry dans 1s...');

      setTimeout(() => {
        if (this.stompClient?.connected) {
          this.publishMessage(senderId, receiverId, content);
        } else {
          console.error('❌ WebSocket toujours non connecté');
        }
      }, 1000);
    }
  }

  private publishMessage(senderId: number, receiverId: number, content: string): void {
    this.stompClient.publish({
      destination: '/app/chat.send',
      body: JSON.stringify({
        senderId,
        receiverId,
        content,
        type: 'TEXT'
      })
    });

    console.log('📤 Message envoyé:', { senderId, receiverId, content });
  }

  sendAudio(senderId: number, receiverId: number, blob: Blob): Observable<any> {
    const formData = new FormData();
    formData.append('senderId', senderId.toString());
    formData.append('receiverId', receiverId.toString());
    formData.append('file', blob, 'audio.webm');

    return this.http.post(`${this.apiUrl}/chat/audio`, formData);
  }

  getConversation(userId1: number, userId2: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/chat/${userId1}/${userId2}`);
  }

  onMessage(): Observable<any> {
    return this.messageSubject.asObservable();
  }
}