import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

export interface LoginPayload {
  email: string;
  password: string;
}
export interface User {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
  role: string;
}

export interface RegisterPayload {
  nom: string;
  prenom: string;
  email: string;
  password: string;
  telephone?: string;
  role?: string;
}
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  
 private api = environment.apiUrl;
  private tokenKey = 'access_token';

  constructor(private http: HttpClient) {}

  // LOGIN
  login(payload: LoginPayload): Observable<string> {
    return this.http
      .post(`${this.api}/login`, payload, { responseType: 'text' })
      .pipe(tap(token => this.setToken(token)));
  }

  // REGISTER
  register(payload: RegisterPayload): Observable<string> {
    return this.http.post(`${this.api}/register`, payload, { responseType: 'text' });
  }

  // SAVE TOKEN
  setToken(token: string): void {
    localStorage.setItem(this.tokenKey, token);
  }

  // GET TOKEN
getToken(): string | null {
  const token = localStorage.getItem(this.tokenKey);
  console.log('getToken() =', token);
  return token;
}

  // CHECK LOGIN
  isLoggedIn(): boolean {
    const token = this.getToken();

    if (!token) return false;

    return this.isTokenValid(token);
  }

  // CHECK TOKEN EXPIRATION
  isTokenValid(token: string): boolean {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiry = payload.exp * 1000;

      return Date.now() < expiry;
    } catch {
      return false;
    }
  }

  // LOGOUT
  logout(): Observable<string> {
    return this.http.post(`${this.api}/logout`, {}, { responseType: 'text' }).pipe(
      tap(() => {
        localStorage.removeItem(this.tokenKey);
      })
    );
  }

   getCurrentUser() {
    return this.http.get<any>(`${this.api}/me`);
  }
   getUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.api}/users`);
  }
  getRoles(): Observable<string[]> {
  return this.http.get<string[]>(`${this.api}/roles`);
}

getUserRole(): string | null {
  const token = this.getToken();
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.role;
  } catch {
    return null;
  }
}

isAdmin(): boolean {
  return this.getUserRole() === 'ADMIN';
}
isPlanificateur(): boolean {
  return this.getUserRole() === 'PLANIFICATEUR';
}
deleteUser(id: number) {
  return this.http.delete(`${this.api}/${id}`, { responseType: 'text' });
}
getUserById(id: number) {
  return this.http.get<User>(`${this.api}/${id}`);
}
updateUser(id: number, user: User) {
  return this.http.put(
    `${this.api}/${id}`,
    user,
    {
      headers: {
        Authorization: `Bearer ${this.getToken()}`
      }
    }
  );
}

getUserId(): number | null {
  const token = this.getToken();
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.id; 
  } catch {
    return null;
  }
}
// Zid hedhi el method fel AuthService

createUserByAdmin(payload: RegisterPayload) {
  return this.http.post(`${this.api}/admin/users`, payload, {
    responseType: 'text',
    headers: { Authorization: `Bearer ${this.getToken()}` }
  });
}
}
