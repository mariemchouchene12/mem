import { Component } from '@angular/core';
import { AuthService, User } from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { ChatComponent } from '../chat-component/chat-component';
import { Sidebar } from '../sidebar/sidebar';

@Component({
  selector: 'app-chat-page-component',
  imports: [CommonModule , ChatComponent , Sidebar],
  templateUrl: './chat-page-component.html',
  styleUrl: './chat-page-component.css',
})
export class ChatPageComponent {

  users: User[] = [];
  selectedUser: User | null = null;
  currentUserId!: number;

  constructor(private authService: AuthService) {}

  ngOnInit(): void {
    this.currentUserId = this.authService.getUserId()!;

    this.authService.getUsers().subscribe({
      next: (data: User[]) => {
        // Exclure soi-même de la liste
        this.users = data.filter(u => u.id !== this.currentUserId);
      },
      error: (err) => console.error('Erreur chargement users:', err)
    });
  }

  selectUser(user: User): void {
    this.selectedUser = user;
  }

}
