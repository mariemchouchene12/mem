import { ChangeDetectorRef, Component } from '@angular/core';
import { ProjetService } from '../../services/projet-service';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Header } from '../header/header';
import { Sidebar } from '../sidebar/sidebar';

@Component({
  selector: 'app-liste-types-projet',
  standalone: true,
  imports: [CommonModule, Header, Sidebar],
  templateUrl: './liste-types-projet.html',
  styleUrl: './liste-types-projet.css',
})
export class ListeTypesProjet {
  typesProjet: any[] = [];
  loading: boolean = true;

  constructor(
    private projetService: ProjetService,
    private router: Router,
    private cd: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadTypesProjet();
  }

  loadTypesProjet(): void {
    this.loading = true;
    this.cd.detectChanges(); // 👈 force UI update

    this.projetService.getTypesProjet().subscribe({
      next: (data: any) => {
        console.log("DATA TYPES PROJET =>", data);

        this.typesProjet = Array.isArray(data) ? data : data?.content || [];

        this.loading = false;
        this.cd.detectChanges(); // 👈 مهم برشا
      },
      error: (err) => {
        console.error("ERROR loading types projet =>", err);

        this.typesProjet = [];
        this.loading = false;

        this.cd.detectChanges(); 
      }
    });
  }

  goToDetail(id: number) {
    this.router.navigate(['/typeProjet', id]); 
  }

  goToTypesProjetPage() {
  this.router.navigate(['/types_projet']);
}
}