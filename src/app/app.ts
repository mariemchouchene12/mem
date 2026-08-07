import { AuthService } from './services/auth.service';
import { Component, signal, inject, Inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { Header } from './components/header/header';
import { Sidebar } from './components/sidebar/sidebar';
import { ChatService } from './services/chat-service';
import { filter } from 'rxjs';
import { NotificationRealtime } from './services/notification-realtime';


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
    private router: Router,
    private notifRealtime: NotificationRealtime  // 🆕
  ) {}



  private tryConnect(): void {
    const token = localStorage.getItem('access_token');
    const userId = this.authService.getUserId();
    if (token && userId) {
      this.chatService.connect(userId);
      this.notifRealtime.connect(userId);  // 🆕
    }
  }

  ngOnDestroy(): void {
    this.chatService.disconnect();
    this.notifRealtime.disconnect();  // 🆕
  }
}