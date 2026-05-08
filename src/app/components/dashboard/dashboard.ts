import { Component } from '@angular/core';
import { Sidebar } from '../sidebar/sidebar';
import { DashbordService } from '../../services/dashbord-service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-dashboard',
  imports: [Sidebar, CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
stats: any = null;

  constructor(private dashboardService: DashbordService) {}

  ngOnInit(): void {
    this.loadStats();
  }

  loadStats() {
    this.dashboardService.getStats().subscribe({
      next: (data) => this.stats = data,
      error: (err) => console.log(err)
    });
  }
}
