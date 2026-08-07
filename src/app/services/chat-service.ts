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

  // ✅ Connexion WebSocket — sans projetId
  connect(userId: number): void {
    if (this.stompClient?.active) return;

    this.stompClient = new Client({
      webSocketFactory: () => new SockJS(`${this.baseUrl}/ws`),
      reconnectDelay: 5000,

      onConnect: () => {
        console.log('✅ WebSocket connecté pour user:', userId);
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

  // ✅ Subscribe lil topic projet — appelée depuis ChatComponent
  subscribeToProject(projetId: number): void {
    if (!this.stompClient?.connected) {
      console.warn('⚠️ WebSocket pas encore connecté, retry dans 500ms...');
      setTimeout(() => this.subscribeToProject(projetId), 500);
      return;
    }

    this.stompClient.subscribe(`/topic/project/${projetId}`, (message: IMessage) => {
      const body = JSON.parse(message.body);
      console.log('📩 Message reçu projet', projetId, ':', body);
      this.messageSubject.next(body);
    });

    console.log('📡 Subscribed to /topic/project/' + projetId);
  }

  // ✅ Envoyer message texte via WebSocket
  sendMessage(senderId: number, receiverId: number, content: string, projetId: number): void {
    if (this.stompClient?.connected) {
      this.publishMessage(senderId, receiverId, content, projetId);
    } else {
      console.warn('⚠️ WebSocket non connecté, retry dans 1s...');
      setTimeout(() => {
        if (this.stompClient?.connected) {
          this.publishMessage(senderId, receiverId, content, projetId);
        } else {
          console.error('❌ WebSocket toujours non connecté');
        }
      }, 1000);
    }
  }

  private publishMessage(senderId: number, receiverId: number, content: string, projetId: number): void {
    this.stompClient.publish({
      destination: '/app/chat.send',
      body: JSON.stringify({
        senderId,
        receiverId,
        projetId,
        content,
        type: 'TEXT'
      })
    });

    console.log('📤 Message envoyé:', { senderId, receiverId, projetId, content });
  }

  // ✅ Envoyer message audio via REST
  sendAudio(senderId: number, receiverId: number, blob: Blob, projetId: number): Observable<any> {
    const formData = new FormData();
    formData.append('senderId', senderId.toString());
    formData.append('receiverId', receiverId.toString());
    formData.append('projetId', projetId.toString());
    formData.append('file', blob, 'audio.webm');

    return this.http.post(`${this.apiUrl}/chat/audio`, formData);
  }

  // ✅ Historique conversation par projet
  getConversation(userId1: number, userId2: number, projetId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/chat/${userId1}/${userId2}/${projetId}`);
  }

  // ✅ Observable messages entrants
  onMessage(): Observable<any> {
    return this.messageSubject.asObservable();
  }

  // ✅ Vérifier connexion
  isConnected(): boolean {
    return this.stompClient?.connected ?? false;
  }

  // ✅ Déconnecter
  disconnect(): void {
    if (this.stompClient?.active) {
      this.stompClient.deactivate();
      console.log('🔌 WebSocket déconnecté');
    }
  }
sendFile(senderId: number, receiverId: number, projetId: number, file: File, addToPhase: boolean) {

  const formData = new FormData();
  formData.append('senderId', senderId.toString());
  formData.append('receiverId', receiverId.toString());
  formData.append('projetId', projetId.toString());
  formData.append('file', file, file.name);
  formData.append('addToPhase', String(addToPhase));

  return this.http.post(`${this.apiUrl}/chat/file`, formData);
}
// Suggestion IA — phase recommandée pour le fichier
suggestPhase(projetId: number, fileName: string): Observable<{ suggestion: string }> {
  return this.http.post<{ suggestion: string }>(
    `${this.apiUrl}/chat/ai-suggest-phase`,
    null,
    { params: { projetId: projetId.toString(), fileName } }
  );
}
getPhaseEnCours(projetId: number): Observable<any> {
  return this.http.get<any>(
    `${this.apiUrl}/chat/phase-en-cours/${projetId}`
  );
}
searchSemantic(projetId: number, query: string): Observable<any[]> {
  return this.http.get<any[]>(`${this.apiUrl}/search-semantic/${projetId}`, {
    params: { query }
  });
}
}