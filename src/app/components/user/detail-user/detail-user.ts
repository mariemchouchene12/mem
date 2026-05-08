import { ChangeDetectorRef, Component } from '@angular/core';
import { AuthService, User } from '../../../services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Header } from '../../header/header';
import { Sidebar } from '../../sidebar/sidebar';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-detail-user',
  imports: [CommonModule ,Sidebar , FormsModule],
  templateUrl: './detail-user.html',
  styleUrl: './detail-user.css',
})
export class DetailUser {
   user!: User;
  editUser!: User;

  errorMessage = '';
  isEditMode = false;

  constructor(
    private route: ActivatedRoute,
    private authService: AuthService,
    private cd: ChangeDetectorRef,
    private router: Router
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.authService.getUserById(id).subscribe({
      next: (data) => {
        this.user = { ...data };
        this.editUser = { ...data };
        this.cd.detectChanges();
      },
      error: () => {
        this.errorMessage = 'Erreur chargement user';
      }
    });
  }

  toggleEdit() {
    this.isEditMode = !this.isEditMode;
    this.editUser = { ...this.user };
  }

saveUser() {

  Swal.fire({
    title: 'Confirmer modification ?',
    text: 'Voulez-vous vraiment modifier cet utilisateur ?',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'Oui, modifier',
    cancelButtonText: 'Non',
    reverseButtons: true
  }).then((result) => {

    if (result.isConfirmed) {

      this.authService.updateUser(this.user.id, this.editUser).subscribe({
        next: () => {

          this.user = { ...this.editUser };
          this.isEditMode = false;

          Swal.fire({
            icon: 'success',
            title: 'Modifié !',
            text: 'Utilisateur mis à jour avec succès',
            timer: 1500,
            showConfirmButton: false
          });

        },
        error: (err) => {

          Swal.fire({
            icon: 'error',
            title: 'Erreur',
            text: 'Erreur lors de la mise à jour'
          });

          console.error(err);
        }
      });

    }

    
  });
}
goBackToUsers(): void {
  this.router.navigate(['/listUser']);
}
  
}
