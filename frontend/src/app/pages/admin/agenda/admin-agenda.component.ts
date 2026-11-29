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
  templateUrl: './admin-agenda.component.html',
  styleUrls: ['./admin-agenda.component.scss']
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

  getStatusPillClass(status: AppointmentStatus): string {
    switch (status) {
      case 'CONFIRMED': return 'status-confirmed';
      case 'PENDING': return 'status-pending';
      case 'COMPLETED': return 'status-completed';
      case 'CANCELED': return 'status-canceled';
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
