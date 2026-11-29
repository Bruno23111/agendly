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
  template: `
    <p-toast></p-toast>

    <div class="flex flex-column gap-4" style="width: 100%; min-width: 0;">
      <!-- Page Header -->
      <div class="flex flex-column sm:flex-row justify-content-between align-items-start sm:align-items-center gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 m-0" style="color: #0F172A; letter-spacing: -0.02em;">
            Equipe de Especialistas & Profissionais
          </h1>
          <p class="text-slate-500 text-sm m-0 mt-1" style="color: #64748B;">
            Configure os especialistas da clínica, escalas de atendimento e disponibilidade de agenda.
          </p>
        </div>
        <div class="flex align-items-center gap-2">
          <button
            pButton
            label="+ Novo Especialista"
            class="btn-novo-especialista font-semibold text-xs border-none cursor-pointer transition-all"
            (click)="openNewProfessionalModal()"
          ></button>
          <button
            pButton
            icon="pi pi-refresh"
            label="Atualizar"
            class="btn-atualizar font-medium text-xs cursor-pointer transition-all flex align-items-center gap-1.5"
            (click)="loadProfessionals()"
          ></button>
        </div>
      </div>

      <!-- Search & Filter Bar (Matching Customers screen) -->
      <div class="card-search bg-white p-3 border-round-xl border-1 flex gap-3 align-items-center" style="border-color: #E2E8F0;">
        <span class="p-input-icon-left flex-1 relative flex align-items-center">
          <i class="pi pi-search absolute text-slate-400 text-sm" style="left: 14px;"></i>
          <input
            type="text"
            pInputText
            class="w-full text-sm search-input-field"
            placeholder="Buscar especialista por nome, e-mail ou WhatsApp..."
            [(ngModel)]="searchQuery"
            (keyup.enter)="loadProfessionals()"
          />
        </span>
        <button
          pButton
          label="Buscar"
          icon="pi pi-search"
          class="btn-novo-especialista font-semibold text-xs px-4"
          (click)="loadProfessionals()"
        ></button>
      </div>

      <!-- Specialists Table -->
      <div class="table-container-card">
        <div class="flex justify-content-between align-items-center mb-3">
          <div class="text-base font-bold text-slate-900" style="color: #0F172A;">
            Especialistas Cadastrados
          </div>
          <div class="text-xs font-medium" style="color: #64748B;">
            Exibindo <strong>{{ professionals().length }}</strong> profissional(is)
          </div>
        </div>

        <p-table
          [value]="professionals()"
          [loading]="loading()"
          [paginator]="true"
          [rows]="10"
          responsiveLayout="scroll"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th class="table-cell-header">ESPECIALISTA</th>
              <th class="table-cell-header">WHATSAPP / TELEFONE</th>
              <th class="table-cell-header">E-MAIL</th>
              <th class="table-cell-header">ATENDIMENTOS</th>
              <th class="table-cell-header">STATUS</th>
              <th class="table-cell-header text-right">AÇÕES RÁPIDAS</th>
            </tr>
          </ng-template>

          <ng-template #body let-prof>
            <tr class="table-row-item cursor-pointer transition-colors" (click)="openProfessionalDetail(prof.id)">
              <!-- Especialista Name & Avatar -->
              <td class="table-cell-data">
                <div class="flex align-items-center" style="gap: 12px;">
                  @if (prof.avatarUrl) {
                    <img [src]="prof.avatarUrl" [alt]="prof.name" class="prof-avatar-img" />
                  } @else {
                    <div class="prof-avatar-circle" [style.background-color]="getAvatarBg(prof.name)">
                      {{ getInitials(prof.name) }}
                    </div>
                  }
                  <div>
                    <div class="font-bold text-xs" style="color: #0F172A; white-space: nowrap;">
                      {{ prof.name }}
                    </div>
                    <div class="text-xs mt-0.5" style="color: #059669; font-weight: 500;">
                      Profissional da Saúde
                    </div>
                  </div>
                </div>
              </td>

              <!-- Phone / WhatsApp -->
              <td class="table-cell-data">
                <span class="font-semibold text-xs flex align-items-center gap-1.5" style="color: #334155;">
                  <i class="pi pi-whatsapp text-emerald-600 text-xs"></i>
                  <span>{{ prof.phone || '—' }}</span>
                </span>
              </td>

              <!-- Email -->
              <td class="table-cell-data">
                <span class="text-xs" style="color: #64748B;">
                  {{ prof.email }}
                </span>
              </td>

              <!-- Appointments Count -->
              <td class="table-cell-data">
                <span class="pill-count text-xs font-semibold px-2.5 py-1 border-round-pill">
                  {{ prof.totalAppointments }} consulta(s)
                </span>
              </td>

              <!-- Status Pill -->
              <td class="table-cell-data">
                <span
                  class="status-pill text-xs font-medium inline-flex align-items-center gap-1.5"
                  [ngStyle]="prof.isActive ? { 'background-color': '#DCFCE7', 'color': '#16A34A' } : { 'background-color': '#F1F5F9', 'color': '#64748B' }"
                >
                  <span class="status-dot">●</span>
                  <span>{{ prof.isActive ? 'Ativo' : 'Inativo' }}</span>
                </span>
              </td>

              <!-- Actions -->
              <td class="table-cell-data text-right" (click)="$event.stopPropagation()">
                <div class="flex align-items-center justify-content-end" style="gap: 8px;">
                  <!-- WhatsApp Direct -->
                  @if (prof.phone) {
                    <a
                      [href]="getWhatsAppLink(prof.phone, prof.name)"
                      target="_blank"
                      class="action-icon-btn text-decoration-none flex align-items-center justify-content-center cursor-pointer"
                      title="Chamar no WhatsApp"
                    >
                      <i class="pi pi-whatsapp text-sm" style="color: #059669;"></i>
                    </a>
                  }

                  <!-- Configure / Edit Drawer Button -->
                  <button
                    type="button"
                    class="action-icon-btn bg-transparent border-none flex align-items-center justify-content-center cursor-pointer"
                    title="Configurar Especialista e Horários"
                    (click)="openProfessionalDetail(prof.id)"
                  >
                    <i class="pi pi-cog text-xs" style="color: #64748B;"></i>
                  </button>
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template #emptymessage>
            <tr>
              <td colspan="6" class="text-center p-6 text-500">
                <i class="pi pi-users text-4xl mb-2 block" style="color: #CBD5E1;"></i>
                <span class="font-bold text-sm block" style="color: #475569;">Nenhum especialista encontrado</span>
                <p class="text-xs m-0 mt-1" style="color: #94A3B8;">Cadastre novos especialistas ou altere o termo da busca.</p>
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>

      <!-- Professional Detail & Configuration Drawer (Matching Customers Drawer) -->
      <p-drawer
        [(visible)]="showDrawer"
        position="right"
        [style]="{ width: '92vw', maxWidth: '560px' }"
        styleClass="shadow-2xl"
      >
        <ng-template #header>
          <div class="flex align-items-center gap-2">
            <i class="pi pi-id-card text-emerald-600 text-lg"></i>
            <span class="font-bold text-base text-slate-900">Configurações do Especialista</span>
          </div>
        </ng-template>

        @if (loadingDetail()) {
          <div class="text-center py-6">
            <p-progressSpinner strokeWidth="4" styleClass="w-3rem h-3rem"></p-progressSpinner>
          </div>
        } @else if (detail()) {
          <div class="flex flex-column gap-4 pt-2">
            <!-- Profile Card -->
            <div class="p-4 bg-white border-round-xl border-1" style="border-color: #E2E8F0; background-color: #F8FAFC;">
              <div class="flex align-items-center gap-3">
                @if (detail()!.professional.avatarUrl) {
                  <img [src]="detail()!.professional.avatarUrl" [alt]="detail()!.professional.name" class="w-3rem h-3rem border-circle object-cover" />
                } @else {
                  <div class="w-3rem h-3rem border-circle text-white font-bold flex align-items-center justify-content-center text-sm"
                       [style.background-color]="getAvatarBg(detail()!.professional.name)">
                    {{ getInitials(detail()!.professional.name) }}
                  </div>
                }
                <div class="flex-1">
                  <div class="font-bold text-base text-slate-900">{{ detail()!.professional.name }}</div>
                  <div class="text-xs text-slate-500 mt-0.5">{{ detail()!.professional.email }}</div>
                  <div class="text-xs font-semibold text-emerald-600 mt-1 flex align-items-center gap-1">
                    <i class="pi pi-whatsapp"></i> {{ detail()!.professional.phone || 'Sem telefone cadastrado' }}
                  </div>
                </div>
                <span
                  class="status-pill text-xs font-semibold px-2.5 py-1 border-round-pill"
                  [ngStyle]="detail()!.professional.isActive ? { 'background-color': '#DCFCE7', 'color': '#16A34A' } : { 'background-color': '#F1F5F9', 'color': '#64748B' }"
                >
                  {{ detail()!.professional.isActive ? 'Ativo' : 'Inativo' }}
                </span>
              </div>
            </div>

            <!-- Form: Dados Básicos -->
            <div class="p-4 bg-white border-round-xl border-1 flex flex-column gap-3" style="border-color: #E2E8F0;">
              <div class="font-bold text-sm text-slate-900 flex align-items-center gap-2">
                <i class="pi pi-user text-xs text-emerald-600"></i>
                <span>Editar Dados Cadastrais</span>
              </div>

              <div class="flex flex-column gap-1">
                <label class="text-xs font-semibold text-slate-600">Nome Completo</label>
                <input type="text" pInputText [(ngModel)]="editName" class="p-2 text-xs w-full border-round-md" />
              </div>

              <div class="grid grid-nogutter gap-3">
                <div class="col flex flex-column gap-1">
                  <label class="text-xs font-semibold text-slate-600">E-mail</label>
                  <input type="email" pInputText [(ngModel)]="editEmail" class="p-2 text-xs w-full border-round-md" />
                </div>
                <div class="col flex flex-column gap-1">
                  <label class="text-xs font-semibold text-slate-600">WhatsApp / Telefone</label>
                  <input type="text" pInputText [(ngModel)]="editPhone" class="p-2 text-xs w-full border-round-md" />
                </div>
              </div>

              <div class="flex flex-column gap-1">
                <label class="text-xs font-semibold text-slate-600">URL da Foto / Avatar</label>
                <input type="text" pInputText [(ngModel)]="editAvatarUrl" placeholder="https://..." class="p-2 text-xs w-full border-round-md" />
              </div>

              <div class="flex align-items-center gap-2 pt-1">
                <input type="checkbox" id="checkActive" [(ngModel)]="editIsActive" class="cursor-pointer" />
                <label for="checkActive" class="text-xs font-medium text-slate-700 cursor-pointer">Profissional Ativo para Receber Agendamentos</label>
              </div>

              <div class="flex justify-content-end pt-2">
                <button
                  pButton
                  label="Salvar Dados"
                  icon="pi pi-check"
                  class="btn-novo-especialista text-xs"
                  [loading]="savingProfile()"
                  (click)="saveProfessionalProfile()"
                ></button>
              </div>
            </div>

            <!-- Configuration: Horários de Atendimento (Working Hours) -->
            <div class="p-4 bg-white border-round-xl border-1 flex flex-column gap-3" style="border-color: #E2E8F0;">
              <div class="flex justify-content-between align-items-center">
                <div class="font-bold text-sm text-slate-900 flex align-items-center gap-2">
                  <i class="pi pi-clock text-xs text-emerald-600"></i>
                  <span>Jornada & Horários de Atendimento</span>
                </div>
                <span class="text-xs text-slate-400">Escala Semanal</span>
              </div>

              <div class="flex flex-column gap-2">
                @for (day of workingDays; track day.dayOfWeek) {
                  <div class="p-2.5 bg-slate-50 border-round-lg border-1 flex flex-column gap-2" style="border-color: #F1F5F9;">
                    <div class="flex align-items-center justify-content-between">
                      <div class="flex align-items-center gap-2">
                        <input type="checkbox" [id]="'day-' + day.dayOfWeek" [(ngModel)]="day.isActive" class="cursor-pointer" />
                        <label [for]="'day-' + day.dayOfWeek" class="text-xs font-bold text-slate-800 cursor-pointer">
                          {{ getDayName(day.dayOfWeek) }}
                        </label>
                      </div>
                      <span class="text-xs" [style.color]="day.isActive ? '#059669' : '#94A3B8'">
                        {{ day.isActive ? 'Atendimento Ativo' : 'Folga / Indisponível' }}
                      </span>
                    </div>

                    @if (day.isActive) {
                      <div class="grid grid-nogutter gap-2 pt-1">
                        <div class="col flex flex-column gap-1">
                          <span class="text-xs text-slate-500 font-medium" style="font-size: 0.7rem;">Início Turno</span>
                          <input type="time" [(ngModel)]="day.startTime" class="p-1 text-xs border-1 border-round-md surface-border w-full" />
                        </div>
                        <div class="col flex flex-column gap-1">
                          <span class="text-xs text-slate-500 font-medium" style="font-size: 0.7rem;">Fim Turno</span>
                          <input type="time" [(ngModel)]="day.endTime" class="p-1 text-xs border-1 border-round-md surface-border w-full" />
                        </div>
                        <div class="col flex flex-column gap-1">
                          <span class="text-xs text-slate-500 font-medium" style="font-size: 0.7rem;">Almoço Início</span>
                          <input type="time" [(ngModel)]="day.lunchStart" class="p-1 text-xs border-1 border-round-md surface-border w-full" />
                        </div>
                        <div class="col flex flex-column gap-1">
                          <span class="text-xs text-slate-500 font-medium" style="font-size: 0.7rem;">Almoço Fim</span>
                          <input type="time" [(ngModel)]="day.lunchEnd" class="p-1 text-xs border-1 border-round-md surface-border w-full" />
                        </div>
                      </div>
                    }
                  </div>
                }
              </div>

              <div class="flex justify-content-end pt-2">
                <button
                  pButton
                  label="Salvar Escala de Horários"
                  icon="pi pi-calendar-plus"
                  class="btn-novo-especialista text-xs"
                  [loading]="savingHours()"
                  (click)="saveWorkingHours()"
                ></button>
              </div>
            </div>

            <!-- Recent Appointments History -->
            <div class="p-4 bg-white border-round-xl border-1 flex flex-column gap-3" style="border-color: #E2E8F0;">
              <div class="font-bold text-sm text-slate-900 flex align-items-center gap-2">
                <i class="pi pi-history text-xs text-emerald-600"></i>
                <span>Histórico Recente de Consultas ({{ detail()!.appointments.length }})</span>
              </div>

              <div class="flex flex-column gap-2 max-h-16rem overflow-y-auto">
                @for (appt of detail()!.appointments; track appt.id) {
                  <div class="p-2.5 bg-slate-50 border-round-lg border-1 flex justify-content-between align-items-center" style="border-color: #F1F5F9;">
                    <div>
                      <div class="font-bold text-xs text-slate-900">{{ appt.customer?.name || 'Cliente' }}</div>
                      <div class="text-xs text-slate-500">{{ appt.service?.name }} • {{ formatDateTime(appt.startTime) }}</div>
                    </div>
                    <span
                      class="status-pill text-xs font-semibold px-2 py-0.5 border-round-pill"
                      [ngStyle]="getStatusPillStyle(appt.status)"
                    >
                      {{ appt.status }}
                    </span>
                  </div>
                } @empty {
                  <div class="text-xs text-slate-400 p-2 text-center">Nenhum atendimento registrado ainda.</div>
                }
              </div>
            </div>
          </div>
        }
      </p-drawer>

      <!-- Modal: Novo Especialista -->
      <p-dialog
        [(visible)]="newModalVisible"
        [modal]="true"
        header="Cadastrar Novo Especialista"
        [style]="{ width: '480px' }"
        [draggable]="false"
        [resizable]="false"
      >
        <div class="flex flex-column gap-3 p-2">
          <p class="text-xs text-slate-500 m-0">
            Adicione um novo profissional para compor a equipe. Por padrão, ele será configurado de Segunda a Sexta, das 08h às 18h.
          </p>

          <div class="flex flex-column gap-1">
            <label class="text-xs font-semibold text-slate-700">Nome Completo *</label>
            <input type="text" pInputText [(ngModel)]="newName" placeholder="Ex: Dr. Felipe Andrade" class="p-2 text-xs w-full border-round-md" />
          </div>

          <div class="flex flex-column gap-1">
            <label class="text-xs font-semibold text-slate-700">E-mail Profissional *</label>
            <input type="email" pInputText [(ngModel)]="newEmail" placeholder="felipe@clinica.com" class="p-2 text-xs w-full border-round-md" />
          </div>

          <div class="flex flex-column gap-1">
            <label class="text-xs font-semibold text-slate-700">WhatsApp / Telefone</label>
            <input type="text" pInputText [(ngModel)]="newPhone" placeholder="+5511999990000" class="p-2 text-xs w-full border-round-md" />
          </div>

          <div class="flex flex-column gap-1">
            <label class="text-xs font-semibold text-slate-700">URL da Foto / Avatar (Opcional)</label>
            <input type="text" pInputText [(ngModel)]="newAvatarUrl" placeholder="https://..." class="p-2 text-xs w-full border-round-md" />
          </div>

          <div class="flex justify-content-end gap-2 mt-3">
            <button
              pButton
              label="Cancelar"
              class="p-button-outlined p-button-secondary text-xs"
              (click)="newModalVisible = false"
            ></button>
            <button
              pButton
              label="Cadastrar Especialista"
              icon="pi pi-check"
              class="btn-novo-especialista text-xs"
              [loading]="creating()"
              (click)="createProfessional()"
            ></button>
          </div>
        </div>
      </p-dialog>
    </div>
  `,
  styles: [`
    .table-container-card {
      background-color: #ffffff;
      border-radius: 14px;
      border: 1px solid #e2e8f0;
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
      padding: 24px;
      width: 100%;
      min-width: 0;
      overflow-x: auto;
      box-sizing: border-box;
    }

    .btn-novo-especialista {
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

    .search-input-field {
      padding: 12px 14px 12px 38px !important;
      border-radius: 10px !important;
      border: 1px solid #e2e8f0 !important;
      background-color: #f8fafc !important;

      &:focus {
        background-color: #ffffff !important;
        border-color: #10B981 !important;
      }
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
      &:hover {
        background-color: #f8fafc;
      }
    }

    .prof-avatar-circle {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      color: #ffffff;
      font-weight: 700;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .prof-avatar-img {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      object-fit: cover;
      flex-shrink: 0;
    }

    .pill-count {
      background-color: #EFF6FF;
      color: #2563EB;
      border: 1px solid #DBEAFE;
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
        this.detail.set(resp);
        this.editName = resp.professional.name;
        this.editEmail = resp.professional.email;
        this.editPhone = resp.professional.phone || '';
        this.editAvatarUrl = resp.professional.avatarUrl || '';
        this.editIsActive = resp.professional.isActive ?? true;

        // Build 7-day schedule map
        this.workingDays = this.buildSevenDaySchedule(resp.workingHours);
        this.loadingDetail.set(false);
      },
      error: () => {
        this.loadingDetail.set(false);
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Falha ao carregar detalhes.' });
      }
    });
  }

  private buildSevenDaySchedule(existing: WorkingHoursItem[]): WorkingHoursItem[] {
    const list: WorkingHoursItem[] = [];
    // 1..6 (Mon..Sat), 0 (Sun)
    const dayOrder = [1, 2, 3, 4, 5, 6, 0];
    for (const d of dayOrder) {
      const match = existing.find(e => e.dayOfWeek === d);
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
