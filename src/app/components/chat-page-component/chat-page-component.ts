import { ChangeDetectorRef, Component } from '@angular/core';
import { AuthService, User } from '../../services/auth.service';
import { CommonModule } from '@angular/common';
import { ChatComponent } from '../chat-component/chat-component';
import { Sidebar } from '../sidebar/sidebar';
import { ProjetListDto } from '../../models/projet.model';
import { ProjetService } from '../../services/projet-service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-chat-page-component',
  imports: [CommonModule , ChatComponent , Sidebar, FormsModule],
  templateUrl: './chat-page-component.html',
  styleUrl: './chat-page-component.css',
})
export class ChatPageComponent {
  
users: User[] = [];
  projets: ProjetListDto[] = [];

  selectedUser: User | null = null;
  selectedProjet: ProjetListDto | null = null;

  currentUserId!: number;

  constructor(
    private authService: AuthService,
    private projetService: ProjetService,
    private cdr: ChangeDetectorRef  // ✅
  ) {}

  ngOnInit(): void {
    this.currentUserId = this.authService.getUserId()!;

    // ✅ Charger users
    this.authService.getUsers().subscribe({
      next: (data: User[]) => {
        this.users = data.filter(u => u.id !== this.currentUserId);
        this.cdr.detectChanges(); // ✅ force update après HTTP
      },
      error: (err) => console.error('Erreur chargement users:', err)
    });

    // ✅ Charger projets
    this.projetService.getAllProjets().subscribe({
      next: (data: ProjetListDto[]) => {
        this.projets = data;
        this.cdr.detectChanges(); // ✅ force update après HTTP
      },
      error: (err) => console.error('Erreur chargement projets:', err)
    });
  }

  selectUser(user: User): void {
    this.selectedUser = user;
    this.cdr.detectChanges(); // ✅
  }

  selectProjet(projet: ProjetListDto): void {
    this.selectedProjet = projet;
    this.selectedUser = null;
    this.cdr.detectChanges(); // ✅
  }

  get canChat(): boolean {
    return !!this.selectedUser && !!this.selectedProjet;
  }
}