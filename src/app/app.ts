import { AuthService } from './services/auth.service';
import { Component, signal, inject, Inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { Header } from './components/header/header';
import { Sidebar } from './components/sidebar/sidebar';
import { ChatService } from './services/chat-service';
import { filter } from 'rxjs';


@Component({
  selector: 'app-root',
  imports: [RouterOutlet ],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
 

  protected readonly title = signal('plm');
  constructor(
    private chatService: ChatService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // ✅ Connecter immédiatement si token existe
    this.tryConnect();

    // ✅ Reconnecter aussi à chaque navigation
    this.router.events
      .pipe(filter(e => e instanceof NavigationEnd))
      .subscribe(() => this.tryConnect());
  }

  private tryConnect(): void {
    const token = localStorage.getItem('access_token');
    const userId = this.authService.getUserId();
    if (token && userId) {
      this.chatService.connect(userId);
    }
  }

  ngOnDestroy(): void {
    this.chatService.disconnect();
  }
}
