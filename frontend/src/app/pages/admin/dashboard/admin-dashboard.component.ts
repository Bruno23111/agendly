import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { TableModule } from 'primeng/table';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { ChartModule } from 'primeng/chart';

import { ApiService } from '../../../core/services/api.service';
import { DashboardMetrics } from '../../../models/models';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, CardModule, TableModule, ProgressSpinnerModule, ChartModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss']
})
export class AdminDashboardComponent implements OnInit {
  private api = inject(ApiService);

  metrics = signal<DashboardMetrics | null>(null);
  loading = signal(false);
  chartData = signal<any>(null);

  chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(128, 128, 128, 0.15)'
        },
        ticks: {
          stepSize: 1,
          color: '#94A3B8',
          font: {
            family: "'Plus Jakarta Sans', sans-serif"
          }
        }
      },
      x: {
        grid: {
          display: false
        },
        ticks: {
          color: '#94A3B8',
          font: {
            family: "'Plus Jakarta Sans', sans-serif"
          }
        }
      }
    }
  };

  ngOnInit(): void {
    this.loadMetrics();
  }

  loadMetrics(): void {
    this.loading.set(true);
    this.api.getDashboardSummary().subscribe({
      next: (data) => {
        this.metrics.set(data);
        this.buildChart(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  buildChart(data: DashboardMetrics): void {
    if (!data.appointmentsByDay || data.appointmentsByDay.length === 0) {
      this.chartData.set(null);
      return;
    }

    const labels = data.appointmentsByDay.map(d => this.formatDate(d.date));
    const counts = data.appointmentsByDay.map(d => d.count);

    this.chartData.set({
      labels,
      datasets: [
        {
          label: 'Atendimentos',
          data: counts,
          backgroundColor: '#10B981',
          hoverBackgroundColor: '#059669',
          borderRadius: 8,
          borderSkipped: false
        }
      ]
    });
  }

  formatDate(dateStr: string): string {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}`;
    }
    return dateStr;
  }
}
