import { ChangeDetectorRef, Component } from '@angular/core';
import { Sidebar } from '../sidebar/sidebar';
import { DashbordService } from '../../services/dashbord-service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables); 
@Component({
  selector: 'app-dashboard',
  imports: [Sidebar, CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
 stats: any = null;
  today = new Date();
 
  private doughnutChart?: Chart;
  private barChart?: Chart;
  private lineChart?: Chart;
  private roleChart?: Chart;
  private tacheChart?: Chart;
 
  constructor(
    private dashboardService: DashbordService,
    private cdr: ChangeDetectorRef
  ) {}
 
  ngOnInit(): void {
    this.loadStats();
  }
 
  loadStats() {
    this.dashboardService.getStats().subscribe({
      next: (data) => {
        this.stats = data;
        this.cdr.detectChanges();
        setTimeout(() => {
          this.initDoughnutChart();
          this.initBarChart();
          this.initLineChart();
          this.initRoleChart();
          this.initTacheChart();
          this.cdr.detectChanges();
        }, 200);
      },
      error: (err) => console.error('Erreur dashboard:', err)
    });
  }
 
  getProgressWidth(totalPhases: number): number {
    if (!this.stats?.typesProjetStats?.length) return 0;
    const max = Math.max(...this.stats.typesProjetStats.map((t: any) => t.totalPhases), 1);
    return Math.round((totalPhases / max) * 100);
  }
 
  getStatutClass(statut: string): string {
    switch (statut) {
      case 'VALIDER': return 'badge-en-cours';
      case 'REALISER': return 'badge-termine';
      default: return 'badge-attente';
    }
  }
 
  getStatutLabel(statut: string): string {
    switch (statut) {
      case 'VALIDER': return 'En cours';
      case 'REALISER': return 'Terminé';
      case 'EN_ATTENTE': return 'En attente';
      default: return statut;
    }
  }
 
  objectKeys(obj: any): string[] {
    return obj ? Object.keys(obj) : [];
  }
 
  // 🆕 Badge classes pour le statut d'une phase (ProjetPhase)
  getPhaseStatutClass(statut: string): string {
    switch (statut) {
      case 'en_cours': return 'badge-en-cours';
      case 'terminee': return 'badge-termine';
      default: return 'badge-attente';
    }
  }
 
  getPhaseStatutLabel(statut: string): string {
    switch (statut) {
      case 'en_cours': return 'En cours';
      case 'terminee': return 'Terminée';
      case 'non_commencee': return 'Non démarrée';
      default: return statut;
    }
  }
 
  // 🆕 Badge classes pour une tâche (StatutTache)
  getTacheClass(statut: string): string {
    switch (statut) {
      case 'EN_COURS': return 'badge-en-cours';
      case 'TERMINEE': return 'badge-termine';
      default: return 'badge-attente';
    }
  }
 
  // 🆕 Badge classes pour un change request (StatusCR)
  getCrClass(statut: string): string {
    switch (statut) {
      case 'APPROUVE': return 'badge-termine';
      case 'REJETE': return 'badge-rejete';
      default: return 'badge-attente';
    }
  }
 
  initDoughnutChart() {
    const canvas = document.getElementById('doughnutChart') as HTMLCanvasElement;
    if (!canvas) return;
    if (this.doughnutChart) this.doughnutChart.destroy();
    const enAttente = Math.max(
      this.stats.totalProjects - this.stats.projectsInProgress - this.stats.completedProjects, 0
    );
    this.doughnutChart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: ['En cours', 'Terminés', 'En attente'],
        datasets: [{
          data: [this.stats.projectsInProgress, this.stats.completedProjects, enAttente],
          backgroundColor: ['#4f46e5', '#059669', '#f59e0b'],
          borderWidth: 0,
          hoverOffset: 8
        }]
      },
      options: { cutout: '70%', plugins: { legend: { display: false } } }
    });
  }
 
  initBarChart() {
    const canvas = document.getElementById('barChart') as HTMLCanvasElement;
    if (!canvas) return;
    if (this.barChart) this.barChart.destroy();
    const labels = this.stats.typesProjetStats.map((t: any) => t.typeProjet);
    const values = this.stats.typesProjetStats.map((t: any) => t.totalPhases);
    this.barChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'Phases',
          data: values,
          backgroundColor: '#4f46e5cc',
          borderRadius: 8,
          borderSkipped: false,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: '#f0f0f0' } },
          x: { grid: { display: false } }
        }
      }
    });
  }
 
  initLineChart() {
    const canvas = document.getElementById('lineChart') as HTMLCanvasElement;
    if (!canvas || !this.stats.projetsParMois) return;
    if (this.lineChart) this.lineChart.destroy();
    const labels = Object.keys(this.stats.projetsParMois);
    const values = Object.values(this.stats.projetsParMois);
    this.lineChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Projets créés',
          data: values as number[],
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79,70,229,0.1)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#4f46e5',
          pointRadius: 5,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: '#f0f0f0' } },
          x: { grid: { display: false } }
        }
      }
    });
  }
 
  initRoleChart() {
    const canvas = document.getElementById('roleChart') as HTMLCanvasElement;
    if (!canvas || !this.stats.usersParRole) return;
    if (this.roleChart) this.roleChart.destroy();
    const labels = Object.keys(this.stats.usersParRole);
    const values = Object.values(this.stats.usersParRole);
    this.roleChart = new Chart(canvas, {
      type: 'pie',
      data: {
        labels,
        datasets: [{
          data: values as number[],
          backgroundColor: ['#4f46e5', '#059669', '#f59e0b', '#e11d48', '#0ea5e9'],
          borderWidth: 0,
        }]
      },
      options: {
        plugins: { legend: { position: 'bottom', labels: { font: { size: 11 } } } }
      }
    });
  }
 
  initTacheChart() {
    const canvas = document.getElementById('tacheChart') as HTMLCanvasElement;
    if (!canvas || !this.stats.tachesParStatut) return;
    if (this.tacheChart) this.tacheChart.destroy();
    const labels = Object.keys(this.stats.tachesParStatut);
    const values = Object.values(this.stats.tachesParStatut);
    this.tacheChart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          data: values as number[],
          backgroundColor: ['#f59e0b', '#4f46e5', '#059669'],
          borderRadius: 8,
          borderSkipped: false,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { stepSize: 1 }, grid: { color: '#f0f0f0' } },
          x: { grid: { display: false } }
        }
      }
    });
  }
}