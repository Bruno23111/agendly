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
  template: `
    <div class="flex flex-column gap-4">
      <!-- Header -->
      <div class="flex flex-column sm:flex-row justify-content-between align-items-start sm:align-items-center gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-bold text-900 m-0 tracking-tight">Dashboard & KPIs</h1>
          <p class="text-500 text-sm m-0 mt-1">Acompanhe o faturamento, volume de consultas e taxa de cancelamentos em tempo real.</p>
        </div>
        <button
          pButton
          label="Atualizar Dados"
          icon="pi pi-refresh"
          class="p-button-outlined p-button-secondary font-bold text-xs"
          (click)="loadMetrics()"
        ></button>
      </div>

      <!-- KPI Cards Grid -->
      @if (loading()) {
        <div class="text-center py-6">
          <p-progressSpinner strokeWidth="4" styleClass="w-3rem h-3rem"></p-progressSpinner>
        </div>
      } @else if (metrics()) {
        <div class="grid">
          <!-- Realized Revenue -->
          <div class="col-12 sm:col-6 lg:col-3">
            <div class="card-elevated p-4 surface-card border-round-xl h-full border-1 border-200 shadow-sm relative overflow-hidden">
              <div class="flex justify-content-between align-items-center mb-3">
                <span class="text-500 font-bold text-xs uppercase tracking-wider">Receita Realizada</span>
                <div class="w-2.5rem h-2.5rem border-round-lg bg-green-50 text-green-600 flex align-items-center justify-content-center">
                  <i class="pi pi-dollar text-base"></i>
                </div>
              </div>
              <div class="text-3xl font-extrabold text-900 tracking-tight">
                R$ {{ ((metrics()?.realizedRevenueCents || 0) / 100).toFixed(2).replace('.', ',') }}
              </div>
              <div class="text-xs text-500 mt-2 flex align-items-center gap-1.5">
                <span class="bg-green-100 text-green-700 font-bold px-1.5 py-0.5 border-round">{{ metrics()?.completedCount }}</span>
                <span>consultas concluídas</span>
              </div>
            </div>
          </div>

          <!-- Expected Revenue -->
          <div class="col-12 sm:col-6 lg:col-3">
            <div class="card-elevated p-4 surface-card border-round-xl h-full border-1 border-200 shadow-sm relative overflow-hidden">
              <div class="flex justify-content-between align-items-center mb-3">
                <span class="text-500 font-bold text-xs uppercase tracking-wider">Receita Prevista</span>
                <div class="w-2.5rem h-2.5rem border-round-lg bg-blue-50 text-blue-600 flex align-items-center justify-content-center">
                  <i class="pi pi-chart-line text-base"></i>
                </div>
              </div>
              <div class="text-3xl font-extrabold text-900 tracking-tight">
                R$ {{ ((metrics()?.expectedRevenueCents || 0) / 100).toFixed(2).replace('.', ',') }}
              </div>
              <div class="text-xs text-500 mt-2 flex align-items-center gap-1.5">
                <span class="bg-blue-100 text-blue-700 font-bold px-1.5 py-0.5 border-round">{{ (metrics()?.confirmedCount || 0) + (metrics()?.pendingCount || 0) }}</span>
                <span>agendamentos ativos</span>
              </div>
            </div>
          </div>

          <!-- Total Appointments -->
          <div class="col-12 sm:col-6 lg:col-3">
            <div class="card-elevated p-4 surface-card border-round-xl h-full border-1 border-200 shadow-sm relative overflow-hidden">
              <div class="flex justify-content-between align-items-center mb-3">
                <span class="text-500 font-bold text-xs uppercase tracking-wider">Total de Atendimentos</span>
                <div class="w-2.5rem h-2.5rem border-round-lg bg-primary-50 text-primary flex align-items-center justify-content-center">
                  <i class="pi pi-calendar text-base"></i>
                </div>
              </div>
              <div class="text-3xl font-extrabold text-900 tracking-tight">
                {{ metrics()?.totalAppointments || 0 }}
              </div>
              <div class="text-xs text-500 mt-2">
                Volume registrado na semana atual
              </div>
            </div>
          </div>

          <!-- Cancellation Rate -->
          <div class="col-12 sm:col-6 lg:col-3">
            <div class="card-elevated p-4 surface-card border-round-xl h-full border-1 border-200 shadow-sm relative overflow-hidden">
              <div class="flex justify-content-between align-items-center mb-3">
                <span class="text-500 font-bold text-xs uppercase tracking-wider">Taxa de Cancelamento</span>
                <div class="w-2.5rem h-2.5rem border-round-lg bg-red-50 text-red-600 flex align-items-center justify-content-center">
                  <i class="pi pi-ban text-base"></i>
                </div>
              </div>
              <div class="text-3xl font-extrabold text-900 tracking-tight">
                {{ (metrics()?.cancellationRate || 0).toFixed(1) }}%
              </div>
              <div class="text-xs text-500 mt-2 flex align-items-center gap-1.5">
                <span class="bg-red-100 text-red-700 font-bold px-1.5 py-0.5 border-round">{{ metrics()?.canceledCount }}</span>
                <span>cancelamentos</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Visual Analytics Grid -->
        <div class="grid mt-2">
          <!-- Daily Evolution Chart -->
          <div class="col-12 lg:col-7">
            <div class="card-elevated p-4 md:p-5 surface-card border-round-xl h-full border-1 border-200 shadow-sm">
              <div class="flex justify-content-between align-items-center mb-4">
                <div>
                  <h3 class="text-lg font-bold text-900 m-0">Evolução de Atendimentos</h3>
                  <span class="text-xs text-500">Distribuição diária de agendamentos realizados</span>
                </div>
              </div>
              @if (chartData()) {
                <p-chart type="bar" [data]="chartData()" [options]="chartOptions" height="280px"></p-chart>
              } @else {
                <div class="text-center py-6 text-500">Sem dados diários no momento.</div>
              }
            </div>
          </div>

          <!-- Table of Day Details -->
          <div class="col-12 lg:col-5">
            <div class="card-elevated p-4 md:p-5 surface-card border-round-xl h-full border-1 border-200 shadow-sm">
              <div class="mb-3">
                <h3 class="text-lg font-bold text-900 m-0">Faturamento por Dia</h3>
                <span class="text-xs text-500">Consultas concluídas ou confirmadas</span>
              </div>
              <p-table [value]="metrics()?.appointmentsByDay || []" styleClass="p-datatable-sm" [rows]="5" [paginator]="true">
                <ng-template #header>
                  <tr>
                    <th>Data</th>
                    <th>Consultas</th>
                    <th class="text-right">Receita (R$)</th>
                  </tr>
                </ng-template>
                <ng-template #body let-day>
                  <tr class="hover:surface-50 transition-colors">
                    <td class="font-bold text-sm text-800">{{ formatDate(day.date) }}</td>
                    <td>
                      <span class="bg-surface-100 text-700 font-bold px-2 py-0.5 border-round text-xs">{{ day.count }}</span>
                    </td>
                    <td class="text-right font-extrabold text-primary text-sm">
                      R$ {{ (day.revenueCents / 100).toFixed(2).replace('.', ',') }}
                    </td>
                  </tr>
                </ng-template>
                <ng-template #emptymessage>
                  <tr>
                    <td colspan="3" class="text-center p-4 text-500 text-xs">Nenhum dado diário registrado.</td>
                  </tr>
                </ng-template>
              </p-table>
            </div>
          </div>
        </div>
      }
    </div>
  `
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
          color: '#f1f5f9'
        },
        ticks: {
          stepSize: 1,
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
          backgroundColor: '#2563eb',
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
