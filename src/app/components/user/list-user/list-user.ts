import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { AuthService, User } from '../../../services/auth.service';
import { CommonModule } from '@angular/common';
import { Header } from '../../header/header';
import { Sidebar } from '../../sidebar/sidebar';
import Swal from 'sweetalert2';
import { Router } from '@angular/router';

@Component({
  selector: 'app-list-user',
  imports: [CommonModule , Header, Sidebar],
  standalone: true,
  templateUrl: './list-user.html',
  styleUrl: './list-user.css',
})
export class ListUser {
   users: User[] = [];
  errorMessage = '';
  private router = inject(Router)
  
  constructor(
    private authService: AuthService,
    private cd: ChangeDetectorRef 
    
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.errorMessage = '';

    this.authService.getUsers().subscribe({
      next: (data: User[]) => {
        console.log('USERS FROM API:', data);

        // 🔥 important fix (immutability)
        this.users = [...data];

        console.log('USERS AFTER ASSIGN:', this.users);

        // 🔥 force UI refresh
        this.cd.detectChanges();
      },
      error: (err) => {
        console.error(err);
        this.errorMessage = 'Erreur chargement';
      }
    });
  }
  deleteUser(id: number) {

  Swal.fire({
    title: 'Supprimer utilisateur ?',
    text: "Cette action est irréversible !",
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#e74c3c',
    cancelButtonColor: '#6c757d',
    confirmButtonText: 'Oui, supprimer',
    cancelButtonText: 'Non'
  }).then((result) => {

    if (result.isConfirmed) {

      this.authService.deleteUser(id).subscribe({
        next: (res) => {
          console.log(res);

          // 🔥 تحديث UI مباشرة
          this.users = this.users.filter(u => u.id !== id);

          this.cd.detectChanges();

          // ✅ success message
          Swal.fire({
            title: 'Supprimé !',
            text: 'Utilisateur supprimé avec succès',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false
          });
        },
        error: (err) => {
          console.error(err);

          Swal.fire({
            title: 'Erreur',
            text: 'Échec de suppression',
            icon: 'error'
          });
        }
      });

    }

  });
}
goToDetail(id: number) {
  this.router.navigate(['/users', id]);
}
}