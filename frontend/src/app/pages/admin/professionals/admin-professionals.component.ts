import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DrawerModule } from 'primeng/drawer';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { TabsModule } from 'primeng/tabs';

import { ApiService } from '../../../core/services/api.service';
import { ProfessionalSummary, ProfessionalDetailResponse, WorkingHoursItem, Appointment } from '../../../models/models';

@Component({
  selector: 'app-admin-professionals',
  standalone: true,
  providers: [MessageService],
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    DrawerModule,
    DialogModule,
    TagModule,
    ToastModule,
    ProgressSpinnerModule,
    TabsModule
  ],
  templateUrl: './admin-professionals.component.html',
  styleUrls: ['./admin-professionals.component.scss']
})
export class AdminProfessionalsComponent implements OnInit {
  private api = inject(ApiService);
  private messageService = inject(MessageService);

  professionals = signal<ProfessionalSummary[]>([]);
  loading = signal(false);
  searchQuery = '';

  // Drawer detail state
  showDrawer = false;
  loadingDetail = signal(false);
  detail = signal<ProfessionalDetailResponse | null>(null);

  // Edit fields
  editName = '';
  editEmail = '';
  editPhone = '';
  editAvatarUrl = '';
  editIsActive = true;
  savingProfile = signal(false);

  // Working hours editing list
  workingDays: WorkingHoursItem[] = [];
  savingHours = signal(false);

  // New modal state
  newModalVisible = false;
  creating = signal(false);
  newName = '';
  newEmail = '';
  newPhone = '';
  newAvatarUrl = '';

  private avatarColors = [
    '#0F766E', '#0369A1', '#047857', '#4338CA', '#6D28D9', '#B45309', '#BE123C'
  ];

  ngOnInit(): void {
    this.loadProfessionals();
  }

  loadProfessionals(): void {
    this.loading.set(true);
    this.api.getAdminProfessionals(this.searchQuery).subscribe({
      next: (profs) => {
        this.professionals.set(profs);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Falha ao carregar especialistas.' });
      }
    });
  }

  openProfessionalDetail(id: string): void {
    this.showDrawer = true;
    this.loadingDetail.set(true);
    this.api.getAdminProfessionalDetail(id).subscribe({
      next: (resp) => {
        const normalized = {
          ...resp,
          appointments: resp.appointments || [],
          workingHours: resp.workingHours || []
        };
        this.detail.set(normalized);
        this.editName = normalized.professional.name;
        this.editEmail = normalized.professional.email;
        this.editPhone = normalized.professional.phone || '';
        this.editAvatarUrl = normalized.professional.avatarUrl || '';
        this.editIsActive = normalized.professional.isActive ?? true;

        // Build 7-day schedule map
        this.workingDays = this.buildSevenDaySchedule(normalized.workingHours);
        this.loadingDetail.set(false);
      },
      error: () => {
        this.loadingDetail.set(false);
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Falha ao carregar detalhes.' });
      }
    });
  }

  private buildSevenDaySchedule(existing: WorkingHoursItem[] | null | undefined): WorkingHoursItem[] {
    const safeExisting = existing || [];
    const list: WorkingHoursItem[] = [];
    // 1..6 (Mon..Sat), 0 (Sun)
    const dayOrder = [1, 2, 3, 4, 5, 6, 0];
    for (const d of dayOrder) {
      const match = safeExisting.find(e => e.dayOfWeek === d);
      if (match) {
        list.push({
          dayOfWeek: d,
          startTime: match.startTime || '08:00',
          endTime: match.endTime || '18:00',
          lunchStart: match.lunchStart || '12:00',
          lunchEnd: match.lunchEnd || '13:00',
          isActive: match.isActive
        });
      } else {
        list.push({
          dayOfWeek: d,
          startTime: '08:00',
          endTime: '18:00',
          lunchStart: '12:00',
          lunchEnd: '13:00',
          isActive: d >= 1 && d <= 5 // Mon-Fri default active
        });
      }
    }
    return list;
  }

  saveProfessionalProfile(): void {
    if (!this.detail()) return;
    this.savingProfile.set(true);
    const id = this.detail()!.professional.id;
    this.api.updateAdminProfessional(id, {
      name: this.editName,
      email: this.editEmail,
      phone: this.editPhone || undefined,
      avatarUrl: this.editAvatarUrl || undefined,
      isActive: this.editIsActive
    }).subscribe({
      next: (updatedUser) => {
        this.savingProfile.set(false);
        this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Dados atualizados com sucesso!' });
        this.loadProfessionals();
        if (this.detail()) {
          this.detail()!.professional = updatedUser;
        }
      },
      error: () => {
        this.savingProfile.set(false);
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Falha ao atualizar dados.' });
      }
    });
  }

  saveWorkingHours(): void {
    if (!this.detail()) return;
    this.savingHours.set(true);
    const id = this.detail()!.professional.id;
    this.api.updateAdminProfessionalWorkingHours(id, this.workingDays).subscribe({
      next: () => {
        this.savingHours.set(false);
        this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Escala de horários atualizada com sucesso!' });
      },
      error: () => {
        this.savingHours.set(false);
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Falha ao atualizar horários.' });
      }
    });
  }

  openNewProfessionalModal(): void {
    this.newName = '';
    this.newEmail = '';
    this.newPhone = '';
    this.newAvatarUrl = '';
    this.newModalVisible = true;
  }

  createProfessional(): void {
    if (!this.newName.trim() || !this.newEmail.trim()) {
      this.messageService.add({ severity: 'warn', summary: 'Atenção', detail: 'Preencha nome e e-mail.' });
      return;
    }

    this.creating.set(true);
    this.api.createAdminProfessional({
      name: this.newName.trim(),
      email: this.newEmail.trim(),
      phone: this.newPhone.trim() || undefined,
      avatarUrl: this.newAvatarUrl.trim() || undefined
    }).subscribe({
      next: () => {
        this.creating.set(false);
        this.newModalVisible = false;
        this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Especialista cadastrado com sucesso!' });
        this.loadProfessionals();
      },
      error: (err) => {
        this.creating.set(false);
        const detail = err.status === 409 ? 'E-mail já cadastrado.' : 'Falha ao cadastrar especialista.';
        this.messageService.add({ severity: 'error', summary: 'Erro', detail });
      }
    });
  }

  getDayName(day: number): string {
    switch (day) {
      case 1: return 'Segunda-feira';
      case 2: return 'Terça-feira';
      case 3: return 'Quarta-feira';
      case 4: return 'Quinta-feira';
      case 5: return 'Sexta-feira';
      case 6: return 'Sábado';
      case 0: return 'Domingo';
      default: return 'Dia';
    }
  }

  getInitials(name?: string): string {
    if (!name) return 'ES';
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

  getWhatsAppLink(phone: string, name: string): string {
    const cleanPhone = phone.replace(/\D/g, '');
    const text = encodeURIComponent(`Olá ${name}, tudo bem? Aqui é da coordenação do Agendly.`);
    return `https://wa.me/${cleanPhone}?text=${text}`;
  }

  formatDateTime(isoString: string): string {
    const d = new Date(isoString);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month} às ${hours}:${minutes}`;
  }

  getStatusPillStyle(status: string): { [key: string]: string } {
    switch (status) {
      case 'COMPLETED': return { 'background-color': '#E0F2FE', 'color': '#0284C7' };
      case 'CONFIRMED': return { 'background-color': '#DCFCE7', 'color': '#16A34A' };
      case 'PENDING': return { 'background-color': '#FEF3C7', 'color': '#D97706' };
      case 'CANCELED': return { 'background-color': '#FEE2E2', 'color': '#DC2626' };
      default: return { 'background-color': '#F1F5F9', 'color': '#64748B' };
    }
  }
}
