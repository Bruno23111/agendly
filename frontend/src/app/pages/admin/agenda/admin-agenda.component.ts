import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { RouterLink } from '@angular/router';

import { ApiService } from '../../../core/services/api.service';
import { Appointment, AppointmentStatus, User, Service } from '../../../models/models';

@Component({
  selector: 'app-admin-agenda',
  standalone: true,
  providers: [MessageService],
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    SelectModule,
    DatePickerModule,
    DialogModule,
    ToastModule,
    ProgressSpinnerModule,
    RouterLink
  ],
  template: `
    <p-toast></p-toast>

    <div class="agenda-container flex flex-column" style="gap: 24px;">
      <!-- Page Header -->
      <div class="flex flex-column sm:flex-row justify-content-between align-items-start sm:align-items-center gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 m-0" style="color: #0F172A; letter-spacing: -0.02em;">
            Agenda de Atendimentos
          </h1>
          <p class="text-slate-500 text-sm m-0 mt-1" style="color: #64748B;">
            Gerencie consultas, horários confirmados e contato direto com pacientes.
          </p>
        </div>
        <div class="flex align-items-center" style="gap: 10px;">
          <!-- Novo Agendamento Button -->
          <button
            pButton
            label="+ Novo Agendamento"
            class="btn-novo-agendamento font-semibold text-xs border-none cursor-pointer transition-all"
            (click)="openNewBookingDialog()"
          ></button>

          <!-- Atualizar Button -->
          <button
            pButton
            icon="pi pi-refresh"
            label="Atualizar"
            class="btn-atualizar font-medium text-xs cursor-pointer transition-all flex align-items-center gap-1.5"
            (click)="loadAppointments()"
          ></button>
        </div>
      </div>

      <!-- 5 KPI Metric Cards -->
      <div class="kpi-grid">
        <!-- 1. Todos os Atendimentos -->
        <div class="card-kpi cursor-pointer transition-all"
             [class.active-kpi]="selectedStatus() === 'ALL'"
             (click)="filterByStatus('ALL')">
          <div class="flex align-items-center gap-2 text-xs font-semibold" style="color: #475569;">
            <i class="pi pi-calendar" style="color: #64748B;"></i>
            <span>Todos os Atendimentos</span>
          </div>
          <div class="text-3xl font-extrabold text-slate-900 mt-2" style="color: #0F172A;">
            {{ counts().all }}
          </div>
          <div class="text-xs mt-1" style="color: #94A3B8;">
            Total na semana
          </div>
        </div>

        <!-- 2. Confirmados -->
        <div class="card-kpi cursor-pointer transition-all"
             [class.active-kpi]="selectedStatus() === 'CONFIRMED'"
             (click)="filterByStatus('CONFIRMED')">
          <div class="flex align-items-center gap-2 text-xs font-semibold" style="color: #059669;">
            <i class="pi pi-calendar" style="color: #10B981;"></i>
            <span>Confirmados</span>
          </div>
          <div class="text-3xl font-extrabold mt-2" style="color: #059669;">
            {{ counts().confirmed }}
          </div>
          <div class="text-xs mt-1" style="color: #94A3B8;">
            Prontos para atendimento
          </div>
        </div>

        <!-- 3. Pendentes -->
        <div class="card-kpi cursor-pointer transition-all"
             [class.active-kpi]="selectedStatus() === 'PENDING'"
             (click)="filterByStatus('PENDING')">
          <div class="flex align-items-center gap-2 text-xs font-semibold" style="color: #D97706;">
            <i class="pi pi-clock" style="color: #F59E0B;"></i>
            <span>Pendentes</span>
          </div>
          <div class="text-3xl font-extrabold mt-2" style="color: #D97706;">
            {{ counts().pending }}
          </div>
          <div class="text-xs mt-1" style="color: #94A3B8;">
            Aguardando confirmação
          </div>
        </div>

        <!-- 4. Concluidos -->
        <div class="card-kpi cursor-pointer transition-all"
             [class.active-kpi]="selectedStatus() === 'COMPLETED'"
             (click)="filterByStatus('COMPLETED')">
          <div class="flex align-items-center gap-2 text-xs font-semibold" style="color: #0284C7;">
            <i class="pi pi-check-circle" style="color: #0284C7;"></i>
            <span>Concluidos</span>
          </div>
          <div class="text-3xl font-extrabold mt-2" style="color: #0F172A;">
            {{ counts().completed }}
          </div>
          <div class="text-xs mt-1" style="color: #94A3B8;">
            Atendimentos finalizados
          </div>
        </div>

        <!-- 5. Cancelados -->
        <div class="card-kpi cursor-pointer transition-all"
             [class.active-kpi]="selectedStatus() === 'CANCELED'"
             (click)="filterByStatus('CANCELED')">
          <div class="flex align-items-center gap-2 text-xs font-semibold" style="color: #DC2626;">
            <i class="pi pi-times-circle" style="color: #EF4444;"></i>
            <span>Cancelados</span>
          </div>
          <div class="text-3xl font-extrabold mt-2" style="color: #DC2626;">
            {{ counts().canceled }}
          </div>
          <div class="text-xs mt-1" style="color: #94A3B8;">
            Horários liberados
          </div>
        </div>
      </div>

      <!-- Main Section Card: Atendimentos Recentes & Próximos -->
      <div class="table-container-card">
        <!-- Title & Filter Toolbar -->
        <div class="text-base font-bold text-slate-900 mb-3" style="color: #0F172A;">
          Atendimentos Recentes & Próximos
        </div>

        <div class="flex flex-column sm:flex-row justify-content-between align-items-start sm:align-items-center gap-3" style="margin-bottom: 24px;">
          <!-- Filter by Professional -->
          <div class="flex align-items-center gap-2">
            <i class="pi pi-filter text-xs" style="color: #94A3B8;"></i>
            <span class="text-xs font-medium" style="color: #475569;">Filtrar por Profissional:</span>
            <p-select
              [options]="professionalOptions()"
              [(ngModel)]="selectedProfessionalId"
              optionLabel="label"
              optionValue="value"
              placeholder="Todos os profissionais"
              (onChange)="loadAppointments()"
              styleClass="text-xs custom-select-filter"
            ></p-select>
          </div>

          <!-- Total Count -->
          <div class="text-xs font-medium" style="color: #64748B;">
            Exibindo {{ appointments().length }} agendamento(s)
          </div>
        </div>

        <!-- Table -->
        <p-table
          [value]="appointments()"
          [loading]="loading()"
          [paginator]="true"
          [rows]="10"
          [rowsPerPageOptions]="[10, 25, 50]"
          responsiveLayout="scroll"
          styleClass="p-datatable-sm modern-table"
        >
          <ng-template #header>
            <tr>
              <th class="table-cell-header">DATA & HORÁRIO</th>
              <th class="table-cell-header">PACIENTE / CLIENTE</th>
              <th class="table-cell-header">PROCEDIMENTO</th>
              <th class="table-cell-header">ESPECIALISTA</th>
              <th class="table-cell-header">VALOR (R$)</th>
              <th class="table-cell-header">STATUS</th>
              <th class="table-cell-header text-right">AÇÕES RÁPIDAS</th>
            </tr>
          </ng-template>

          <ng-template #body let-appt>
            <tr class="table-row-item transition-colors">
              <!-- Data & Horário -->
              <td class="table-cell-data">
                <div class="font-bold text-xs" style="color: #0F172A; white-space: nowrap;">
                  {{ formatDateTime(appt.startTime) }}
                </div>
                <div class="text-xs mt-1" style="color: #94A3B8; white-space: nowrap;">
                  {{ formatDuration(appt.startTime, appt.endTime) }}
                </div>
              </td>

              <!-- Paciente / Cliente -->
              <td class="table-cell-data">
                <div class="flex align-items-center" style="gap: 12px;">
                  <!-- Avatar initials -->
                  <div
                    class="client-avatar text-white text-xs font-bold flex align-items-center justify-content-center flex-shrink-0"
                    [style.background-color]="getAvatarBg(appt.customer?.name)"
                  >
                    {{ getInitials(appt.customer?.name) }}
                  </div>
                  <div>
                    <div class="font-bold text-xs" style="color: #0F172A; white-space: nowrap;">
                      {{ appt.customer?.name }}
                    </div>
                    <div class="text-xs mt-1" style="color: #94A3B8; white-space: nowrap;">
                      {{ appt.customer?.phone }}
                    </div>
                  </div>
                </div>
              </td>

              <!-- Procedimento -->
              <td class="table-cell-data">
                <span class="text-xs" style="color: #334155;">
                  {{ appt.service?.name }}
                </span>
              </td>

              <!-- Especialista -->
              <td class="table-cell-data">
                <span class="text-xs" style="color: #334155; white-space: nowrap;">
                  {{ appt.user?.name }}
                </span>
              </td>

              <!-- Valor (R$) -->
              <td class="table-cell-data">
                <span class="font-bold text-xs" style="color: #0F172A; white-space: nowrap;">
                  R$ {{ (appt.totalPriceCents / 100).toFixed(2).replace('.', ',') }}
                </span>
              </td>

              <!-- Status Pill -->
              <td class="table-cell-data">
                <span
                  class="status-pill text-xs font-medium inline-flex align-items-center gap-1.5"
                  [ngStyle]="getStatusPillStyle(appt.status)"
                >
                  <span class="status-dot">●</span>
                  <span>{{ getStatusLabel(appt.status) }}</span>
                </span>
              </td>

              <!-- Ações Rápidas -->
              <td class="table-cell-data text-right">
                <div class="flex align-items-center justify-content-end" style="gap: 8px;">
                  <!-- WhatsApp -->
                  <a
                    [href]="getWhatsAppLink(appt)"
                    target="_blank"
                    class="action-icon-btn whatsapp-btn text-decoration-none flex align-items-center justify-content-center cursor-pointer"
                    title="Conversar no WhatsApp"
                  >
                    <i class="pi pi-whatsapp text-sm" style="color: #059669;"></i>
                  </a>

                  <!-- Confirm / Mark as Completed -->
                  @if (appt.status === 'CONFIRMED' || appt.status === 'PENDING') {
                    <button
                      type="button"
                      class="action-icon-btn confirm-btn bg-transparent border-none flex align-items-center justify-content-center cursor-pointer"
                      title="Marcar como Concluído"
                      (click)="updateStatus(appt, 'COMPLETED')"
                    >
                      <i class="pi pi-check text-xs" style="color: #059669;"></i>
                    </button>
                  }

                  <!-- Edit / Detalhes -->
                  <button
                    type="button"
                    class="action-icon-btn edit-btn bg-transparent border-none flex align-items-center justify-content-center cursor-pointer"
                    title="Ver Detalhes"
                    (click)="openDetailDialog(appt)"
                  >
                    <i class="pi pi-pencil text-xs" style="color: #64748B;"></i>
                  </button>

                  <!-- Cancel -->
                  @if (appt.status !== 'CANCELED' && appt.status !== 'COMPLETED') {
                    <button
                      type="button"
                      class="action-icon-btn cancel-btn bg-transparent border-none flex align-items-center justify-content-center cursor-pointer"
                      title="Cancelar Agendamento"
                      (click)="confirmCancel(appt)"
                    >
                      <i class="pi pi-times-circle text-xs" style="color: #DC2626;"></i>
                    </button>
                  }
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template #emptymessage>
            <tr>
              <td colspan="7" class="text-center p-6 text-500">
                <i class="pi pi-calendar-times text-4xl mb-2 block" style="color: #CBD5E1;"></i>
                <span class="font-bold text-sm block" style="color: #475569;">Nenhum agendamento encontrado</span>
                <p class="text-xs m-0 mt-1" style="color: #94A3B8;">Não existem consultas cadastradas para o filtro selecionado.</p>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>
    </div>

    <!-- Dialog: Novo Agendamento Rápido -->
    <p-dialog
      [(visible)]="newBookingDialogVisible"
      [modal]="true"
      header="Novo Agendamento"
      [style]="{ width: '480px' }"
      [draggable]="false"
      [resizable]="false"
    >
      <div class="flex flex-column gap-3 p-2">
        <p class="text-xs text-500 m-0">Para agendamento direto de clientes, você também pode utilizar o link público:</p>
        <div class="p-3 bg-slate-50 border-round-lg border-1 surface-border flex align-items-center justify-content-between">
          <span class="text-xs font-mono text-700">http://localhost:4200/agendar</span>
          <a
            routerLink="/agendar"
            target="_blank"
            class="text-xs font-bold text-primary no-underline flex align-items-center gap-1"
          >
            Abrir <i class="pi pi-external-link text-xs"></i>
          </a>
        </div>
        <div class="flex justify-content-end gap-2 mt-3">
          <button
            pButton
            label="Fechar"
            class="p-button-outlined p-button-secondary text-xs"
            (click)="newBookingDialogVisible = false"
          ></button>
        </div>
      </div>
    </p-dialog>

    <!-- Dialog: Detalhes do Agendamento -->
    <p-dialog
      [(visible)]="detailDialogVisible"
      [modal]="true"
      [header]="'Detalhes: ' + selectedAppt?.customer?.name"
      [style]="{ width: '450px' }"
      [draggable]="false"
    >
      @if (selectedAppt) {
        <div class="flex flex-column gap-3 text-sm p-1">
          <div class="flex justify-content-between border-bottom-1 surface-border pb-2">
            <span class="text-500 text-xs">Procedimento:</span>
            <span class="font-bold text-xs text-900">{{ selectedAppt.service?.name }}</span>
          </div>
          <div class="flex justify-content-between border-bottom-1 surface-border pb-2">
            <span class="text-500 text-xs">Especialista:</span>
            <span class="font-bold text-xs text-900">{{ selectedAppt.user?.name }}</span>
          </div>
          <div class="flex justify-content-between border-bottom-1 surface-border pb-2">
            <span class="text-500 text-xs">Horário:</span>
            <span class="font-bold text-xs text-900">{{ formatDateTime(selectedAppt.startTime) }}</span>
          </div>
          <div class="flex justify-content-between border-bottom-1 surface-border pb-2">
            <span class="text-500 text-xs">Contato:</span>
            <span class="font-bold text-xs text-900">{{ selectedAppt.customer?.phone }}</span>
          </div>
          <div class="flex justify-content-between border-bottom-1 surface-border pb-2">
            <span class="text-500 text-xs">Valor:</span>
            <span class="font-bold text-xs text-primary">R$ {{ (selectedAppt.totalPriceCents / 100).toFixed(2).replace('.', ',') }}</span>
          </div>
          <div class="flex justify-content-between">
            <span class="text-500 text-xs">Status:</span>
            <span class="status-pill px-2.5 py-0.5 border-round-pill text-xs font-semibold" [ngStyle]="getStatusPillStyle(selectedAppt.status)">
              {{ getStatusLabel(selectedAppt.status) }}
            </span>
          </div>
        </div>
      }
    </p-dialog>
  `,
  styles: [`
    .agenda-container {
      width: 100%;
      max-width: 100%;
      min-width: 0;
      box-sizing: border-box;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 16px;
      width: 100%;
      min-width: 0;

      @media (max-width: 1200px) {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
      @media (max-width: 768px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      @media (max-width: 480px) {
        grid-template-columns: 1fr;
      }
    }

    .card-kpi {
      background-color: #ffffff;
      border-radius: 14px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
      padding: 18px 20px;
      min-width: 0;
      transition: all 0.2s ease-in-out;

      &:hover {
        border-color: #cbd5e1;
        box-shadow: 0 4px 6px -1px rgba(15, 23, 42, 0.08);
        transform: translateY(-1px);
      }

      &.active-kpi {
        box-shadow: 0 0 0 2px #10B981, 0 1px 3px rgba(15, 23, 42, 0.04);
      }
    }

    .table-container-card {
      background-color: #ffffff;
      border-radius: 14px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
      padding: 24px;
      width: 100%;
      max-width: 100%;
      min-width: 0;
      overflow-x: auto;
      box-sizing: border-box;
    }

    .btn-novo-agendamento {
      background-color: #10B981 !important;
      color: #ffffff !important;
      border-radius: 10px !important;
      padding: 10px 18px !important;

      &:hover {
        background-color: #059669 !important;
      }
    }

    .btn-atualizar {
      background-color: #ffffff !important;
      border: 1px solid #e2e8f0 !important;
      color: #1e293b !important;
      border-radius: 10px !important;
      padding: 10px 16px !important;

      &:hover {
        background-color: #f8fafc !important;
      }
    }

    .custom-select-filter {
      font-size: 0.75rem !important;
      border-radius: 10px !important;
      border: 1px solid #e2e8f0 !important;
    }

    :host ::ng-deep .custom-select-filter .p-select {
      border-radius: 10px !important;
    }

    .table-cell-header {
      padding: 14px 18px !important;
      font-size: 0.75rem !important;
      font-weight: 600 !important;
      letter-spacing: 0.05em !important;
      color: #64748B !important;
      background: transparent !important;
      border-bottom: 1px solid #e2e8f0 !important;
    }

    .table-cell-data {
      padding: 14px 18px !important;
      border-bottom: 1px solid #f1f5f9 !important;
    }

    .table-row-item {
      transition: background-color 0.15s ease-in-out;

      &:hover {
        background-color: #f8fafc;
      }
    }

    .client-avatar {
      width: 34px;
      height: 34px;
      border-radius: 50% !important;
    }

    .status-pill {
      border-radius: 999px !important;
      padding: 4px 12px !important;
    }

    .action-icon-btn {
      width: 32px;
      height: 32px;
      border-radius: 10px !important;
      transition: all 0.15s ease-in-out;

      &:hover {
        background-color: #f1f5f9;
      }
    }
  `]
})
export class AdminAgendaComponent implements OnInit {
  private api = inject(ApiService);
  private messageService = inject(MessageService);

  allAppointments = signal<Appointment[]>([]);
  appointments = signal<Appointment[]>([]);
  loading = signal(false);

  selectedStatus = signal<string>('ALL');
  selectedProfessionalId: string | null = null;
  professionalOptions = signal<{ label: string; value: string | null }[]>([]);

  newBookingDialogVisible = false;
  detailDialogVisible = false;
  selectedAppt: Appointment | null = null;

  counts = computed(() => {
    const list = this.allAppointments();
    return {
      all: list.length,
      confirmed: list.filter(a => a.status === 'CONFIRMED').length,
      pending: list.filter(a => a.status === 'PENDING').length,
      completed: list.filter(a => a.status === 'COMPLETED').length,
      canceled: list.filter(a => a.status === 'CANCELED').length,
    };
  });

  private avatarColors = [
    '#0F766E', // teal
    '#0369A1', // sky
    '#047857', // emerald
    '#4338CA', // indigo
    '#6D28D9', // purple
    '#B45309', // amber
    '#BE123C', // rose
  ];

  ngOnInit(): void {
    this.loadProfessionals();
    this.loadAppointments();
  }

  loadProfessionals(): void {
    this.api.getPublicProfessionals().subscribe({
      next: (profs) => {
        const opts: { label: string; value: string | null }[] = [{ label: 'Todos os profissionais', value: null }];
        profs.forEach(p => opts.push({ label: p.name, value: p.id }));
        this.professionalOptions.set(opts);
      }
    });
  }

  filterByStatus(status: string): void {
    this.selectedStatus.set(status);
    this.applyLocalFilter();
  }

  loadAppointments(): void {
    this.loading.set(true);
    const filter = {
      professionalId: this.selectedProfessionalId || undefined
    };

    this.api.getAdminAppointments(filter).subscribe({
      next: (appts) => {
        this.allAppointments.set(appts);
        this.applyLocalFilter();
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Falha ao carregar agendamentos.' });
      }
    });
  }

  applyLocalFilter(): void {
    const status = this.selectedStatus();
    if (status === 'ALL') {
      this.appointments.set(this.allAppointments());
    } else {
      this.appointments.set(this.allAppointments().filter(a => a.status === status));
    }
  }

  formatDateTime(isoString: string): string {
    const d = new Date(isoString);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month} às ${hours}:${minutes}`;
  }

  formatDuration(startIso: string, endIso: string): string {
    const start = new Date(startIso).getTime();
    const end = new Date(endIso).getTime();
    const mins = Math.round((end - start) / 60000);
    return `${mins} min`;
  }

  getInitials(name?: string): string {
    if (!name) return 'CL';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  }

  getAvatarBg(name?: string): string {
    if (!name) return this.avatarColors[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const idx = Math.abs(hash) % this.avatarColors.length;
    return this.avatarColors[idx];
  }

  getStatusLabel(status: AppointmentStatus): string {
    switch (status) {
      case 'CONFIRMED': return 'Confirmado';
      case 'PENDING': return 'Pendente';
      case 'COMPLETED': return 'Concluido';
      case 'CANCELED': return 'Cancelado';
    }
  }

  getStatusPillStyle(status: AppointmentStatus): { [key: string]: string } {
    switch (status) {
      case 'COMPLETED':
        return { 'background-color': '#E0F2FE', 'color': '#0284C7' };
      case 'CONFIRMED':
        return { 'background-color': '#DCFCE7', 'color': '#16A34A' };
      case 'PENDING':
        return { 'background-color': '#FEF3C7', 'color': '#D97706' };
      case 'CANCELED':
        return { 'background-color': '#FEE2E2', 'color': '#DC2626' };
    }
  }

  getWhatsAppLink(appt: Appointment): string {
    const phone = appt.customer?.phone?.replace(/\D/g, '') || '';
    const text = encodeURIComponent(`Olá ${appt.customer?.name}, tudo bem? Aqui é da equipe Agendly a respeito do seu agendamento.`);
    return `https://wa.me/${phone}?text=${text}`;
  }

  updateStatus(appt: Appointment, newStatus: AppointmentStatus): void {
    this.api.updateAppointmentStatus(appt.id, newStatus).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Status atualizado com sucesso!' });
        this.loadAppointments();
      },
      error: () => {
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Falha ao atualizar status.' });
      }
    });
  }

  confirmCancel(appt: Appointment): void {
    if (confirm(`Deseja realmente cancelar o agendamento de ${appt.customer?.name}?`)) {
      this.updateStatus(appt, 'CANCELED');
    }
  }

  openNewBookingDialog(): void {
    this.newBookingDialogVisible = true;
  }

  openDetailDialog(appt: Appointment): void {
    this.selectedAppt = appt;
    this.detailDialogVisible = true;
  }
}
