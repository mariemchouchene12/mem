import { Component } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  logout(): void {

    this.auth.logout().subscribe({
      next: () => {
     
        localStorage.removeItem('access_token');

       
        this.router.navigate(['/login']);
      },
      error: () => {
      
        localStorage.removeItem('access_token');
        this.router.navigate(['/login']);
      }
    });

  }

}
