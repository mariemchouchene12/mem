import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AiChatService {
  private apiUrl = `${environment.apiUrl}/chat`;
  
  private baseUrl = `${environment.apiUrl}/projets`;

  constructor(private http: HttpClient) {}

  sendMessage(data: any): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }

  getHistory(projetId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/history/${projetId}`);
  }

  getConversation(userId1: number, userId2: number, projetId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/conversation`, {
      params: { userId1, userId2, projetId }
    });
  }

  getUsersProjet(projetId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/users/${projetId}`);
  }

  countUnread(userId: number): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/unread/${userId}`);
  }

  markAsRead(messageId: number): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/read/${messageId}`, {});
  }

  // ✅ Créer tâche via formulaire
  createTache(data: {
    titre: string;
    description: string;
    userId: number;
    phaseId: number;
    projetId: number;
    senderId: number;
  }): Observable<any> {
    return this.http.post(`${this.apiUrl}/tache`, data);
  }

  // ✅ Récupérer phases d'un projet
  getPhasesByProjet(projetId: number): Observable<any[]> {
    return this.http.get<any[]>(
      `${this.baseUrl}/${projetId}/phases`
    );
  }

  uploadFile(formData: FormData): Observable<any> {
  return this.http.post(`${this.apiUrl}/upload-file`, formData);
}
getDocumentModelesByProjet(projetId: number): Observable<any[]> {
  return this.http.get<any[]>(
    `${this.apiUrl}/document-modeles/${projetId}`
  );
}

  getDocumentModelesByPhase(phaseId: number): Observable<any[]> {
    return this.http.get<any[]>(
      `${environment.apiUrl}/admin/types-projet/projet-phases/${phaseId}/documents-grouped`
    );
  }
  getChatDocsByPhase(phaseId: number): Observable<any[]> {
  return this.http.get<any[]>(
    `${environment.apiUrl}/documents/phase/${phaseId}`
  );
}

searchMessages(projetId: number, query: string): Observable<any[]> {
  return this.http.get<any[]>(`${this.apiUrl}/search/${projetId}`, {
    params: { query }
  });
}
clearHistory(projetId: number): Observable<void> {
  return this.http.delete<void>(`${this.apiUrl}/history/${projetId}`);
}

downloadFile(fileName: string): Observable<Blob> {
  return this.http.get(
    `${this.apiUrl}/files/chat/${fileName}`,
    { responseType: 'blob' }
  );
}
searchSemantic(projetId: number, query: string): Observable<any[]> {
  return this.http.get<any[]>(`${this.apiUrl}/search-semantic/${projetId}`, {
    params: { query }
  });
}

}