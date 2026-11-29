import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { ApiService } from '../../../core/services/api.service';
import { Service } from '../../../models/models';

@Component({
  selector: 'app-admin-services',
  standalone: true,
  providers: [MessageService],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    InputNumberModule,
    ToggleSwitchModule,
    DialogModule,
    TagModule,
    ToastModule
  ],
  template: `
    <p-toast></p-toast>

    <div class="flex flex-column gap-4">
      <!-- Header -->
      <div class="flex flex-column sm:flex-row justify-content-between align-items-start sm:align-items-center gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-bold text-900 m-0 tracking-tight">Catálogo de Serviços</h1>
          <p class="text-500 text-sm m-0 mt-1">Configure procedimentos, duração, intervalo de higienização/preparação e preços.</p>
        </div>
        <button
          pButton
          label="Novo Serviço"
          icon="pi pi-plus"
          class="p-button-primary font-bold text-sm shadow-sm"
          (click)="openCreateModal()"
        ></button>
      </div>

      <!-- Services Table -->
      <div class="card-elevated surface-card border-round-xl overflow-hidden shadow-sm">
        <p-table
          [value]="services()"
          [loading]="loading()"
          [paginator]="true"
          [rows]="10"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th>Procedimento & Descrição</th>
              <th>Preço Unitário</th>
              <th>Tempo de Atendimento</th>
              <th>Intervalo (Buffer)</th>
              <th>Visibilidade</th>
              <th>Status</th>
              <th class="text-right">Ações</th>
            </tr>
          </ng-template>

          <ng-template #body let-svc>
            <tr class="hover:surface-50 transition-colors">
              <td>
                <div class="font-bold text-900 text-sm">{{ svc.name }}</div>
                <div class="text-xs text-500 max-w-20rem text-truncate mt-0.5">{{ svc.description }}</div>
              </td>
              <td>
                <span class="font-extrabold text-900 text-sm">
                  R$ {{ (svc.priceCents / 100).toFixed(2).replace('.', ',') }}
                </span>
              </td>
              <td>
                <span class="inline-flex align-items-center gap-1 text-xs font-semibold text-700 bg-surface-100 px-2 py-0.5 border-round">
                  <i class="pi pi-clock text-primary text-xs"></i> {{ svc.durationMinutes }} min
                </span>
              </td>
              <td>
                <span class="text-xs text-600 font-medium">+{{ svc.bufferMinutes }} min</span>
              </td>
              <td>
                <p-tag
                  [value]="svc.allowPublicBooking ? 'Agendamento Online' : 'Apenas Interno'"
                  [severity]="svc.allowPublicBooking ? 'success' : 'secondary'"
                  [rounded]="true"
                ></p-tag>
              </td>
              <td>
                <p-tag
                  [value]="svc.isActive ? 'Ativo' : 'Inativo'"
                  [severity]="svc.isActive ? 'info' : 'danger'"
                  [rounded]="true"
                ></p-tag>
              </td>
              <td class="text-right">
                <div class="flex align-items-center justify-content-end gap-1">
                  <button
                    pButton
                    icon="pi pi-pencil"
                    class="p-button-rounded p-button-text p-button-secondary p-button-sm"
                    title="Editar Serviço"
                    (click)="openEditModal(svc)"
                  ></button>
                  @if (svc.isActive) {
                    <button
                      pButton
                      icon="pi pi-trash"
                      class="p-button-rounded p-button-text p-button-danger p-button-sm"
                      title="Desativar Serviço"
                      (click)="confirmDelete(svc)"
                    ></button>
                  }
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template #emptymessage>
            <tr>
              <td colspan="7" class="text-center p-6 text-500">
                Nenhum serviço cadastrado.
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>

      <!-- Create / Edit Dialog -->
      <p-dialog
        [(visible)]="showModal"
        [header]="isEditing() ? 'Editar Serviço' : 'Cadastrar Novo Serviço'"
        [modal]="true"
        [style]="{ width: '92vw', maxWidth: '540px' }"
        styleClass="border-round-2xl shadow-xl"
      >
        <form [formGroup]="serviceForm" (ngSubmit)="saveService()" class="pt-2">
          <div class="field mb-3">
            <label for="name" class="block font-semibold text-700 text-xs uppercase mb-1">Nome do Procedimento *</label>
            <input id="name" type="text" pInputText class="w-full p-3 text-sm" placeholder="Ex: Consulta Médica Geral" formControlName="name" />
          </div>

          <div class="field mb-3">
            <label for="description" class="block font-semibold text-700 text-xs uppercase mb-1">Descrição Detalhada</label>
            <textarea id="description" pTextarea rows="2" class="w-full p-3 text-sm" placeholder="Explique o que inclui o procedimento..." formControlName="description"></textarea>
          </div>

          <div class="grid">
            <div class="col-12 sm:col-4 field mb-3">
              <label for="price" class="block font-semibold text-700 text-xs uppercase mb-1">Preço (R$) *</label>
              <p-inputNumber id="price" mode="currency" currency="BRL" locale="pt-BR" formControlName="price" styleClass="w-full" inputStyleClass="w-full p-3 text-sm"></p-inputNumber>
            </div>

            <div class="col-12 sm:col-4 field mb-3">
              <label for="duration" class="block font-semibold text-700 text-xs uppercase mb-1">Duração (min) *</label>
              <p-inputNumber id="duration" suffix=" min" [min]="5" [step]="5" formControlName="durationMinutes" styleClass="w-full" inputStyleClass="w-full p-3 text-sm"></p-inputNumber>
            </div>

            <div class="col-12 sm:col-4 field mb-3">
              <label for="buffer" class="block font-semibold text-700 text-xs uppercase mb-1">Intervalo pós (min)</label>
              <p-inputNumber id="buffer" suffix=" min" [min]="0" [step]="5" formControlName="bufferMinutes" styleClass="w-full" inputStyleClass="w-full p-3 text-sm"></p-inputNumber>
            </div>
          </div>

          <div class="flex align-items-center justify-content-between p-3 surface-50 border-1 surface-border border-round-xl mb-3">
            <div>
              <div class="font-bold text-sm text-900">Permitir Agendamento Online</div>
              <div class="text-xs text-500">Exibir este procedimento na página pública para os clientes.</div>
            </div>
            <p-toggleswitch formControlName="allowPublicBooking"></p-toggleswitch>
          </div>

          @if (isEditing()) {
            <div class="flex align-items-center justify-content-between p-3 surface-50 border-1 surface-border border-round-xl mb-4">
              <div>
                <div class="font-bold text-sm text-900">Procedimento Ativo</div>
                <div class="text-xs text-500">Serviços inativos não aparecem para novos agendamentos.</div>
              </div>
              <p-toggleswitch formControlName="isActive"></p-toggleswitch>
            </div>
          }

          <div class="flex justify-content-end gap-2 pt-3 border-top-1 surface-border">
            <button pButton type="button" label="Cancelar" class="p-button-text p-button-secondary font-bold text-sm" (click)="showModal = false"></button>
            <button pButton type="submit" [label]="isEditing() ? 'Salvar Alterações' : 'Criar Serviço'" class="p-button-primary font-bold text-sm px-4" [disabled]="serviceForm.invalid" [loading]="saving()"></button>
          </div>
        </form>
      </p-dialog>
    </div>
  `
})
export class AdminServicesComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private messageService = inject(MessageService);

  services = signal<Service[]>([]);
  loading = signal(false);
  saving = signal(false);

  showModal = false;
  isEditing = signal(false);
  currentEditingId: string | null = null;

  serviceForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    description: [''],
    price: [150, [Validators.required, Validators.min(0)]],
    durationMinutes: [45, [Validators.required, Validators.min(5)]],
    bufferMinutes: [15, [Validators.required, Validators.min(0)]],
    allowPublicBooking: [true],
    isActive: [true]
  });

  ngOnInit(): void {
    this.loadServices();
  }

  loadServices(): void {
    this.loading.set(true);
    this.api.getAdminServices().subscribe({
      next: (data) => {
        this.services.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openCreateModal(): void {
    this.isEditing.set(false);
    this.currentEditingId = null;
    this.serviceForm.reset({
      name: '',
      description: '',
      price: 150,
      durationMinutes: 45,
      bufferMinutes: 15,
      allowPublicBooking: true,
      isActive: true
    });
    this.showModal = true;
  }

  openEditModal(svc: Service): void {
    this.isEditing.set(true);
    this.currentEditingId = svc.id;
    this.serviceForm.patchValue({
      name: svc.name,
      description: svc.description,
      price: svc.priceCents / 100,
      durationMinutes: svc.durationMinutes,
      bufferMinutes: svc.bufferMinutes,
      allowPublicBooking: svc.allowPublicBooking,
      isActive: svc.isActive
    });
    this.showModal = true;
  }

  saveService(): void {
    if (this.serviceForm.invalid) return;
    this.saving.set(true);

    const val = this.serviceForm.value;
    const priceCents = Math.round((val.price || 0) * 100);

    const payload = {
      name: val.name!,
      description: val.description || '',
      priceCents,
      durationMinutes: val.durationMinutes!,
      bufferMinutes: val.bufferMinutes || 0,
      allowPublicBooking: !!val.allowPublicBooking,
      isActive: val.isActive !== undefined ? !!val.isActive : true
    };

    if (this.isEditing() && this.currentEditingId) {
      this.api.updateService(this.currentEditingId, payload).subscribe({
        next: () => {
          this.saving.set(false);
          this.showModal = false;
          this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Serviço atualizado com sucesso!' });
          this.loadServices();
        },
        error: () => {
          this.saving.set(false);
          this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Falha ao atualizar serviço.' });
        }
      });
    } else {
      this.api.createService(payload).subscribe({
        next: () => {
          this.saving.set(false);
          this.showModal = false;
          this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Serviço cadastrado com sucesso!' });
          this.loadServices();
        },
        error: () => {
          this.saving.set(false);
          this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Falha ao cadastrar serviço.' });
        }
      });
    }
  }

  confirmDelete(svc: Service): void {
    if (confirm(`Deseja realmente desativar o serviço "${svc.name}"?`)) {
      this.api.deleteService(svc.id).subscribe({
        next: () => {
          this.messageService.add({ severity: 'info', summary: 'Desativado', detail: 'Serviço desativado com sucesso!' });
          this.loadServices();
        },
        error: () => {
          this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Falha ao desativar serviço.' });
        }
      });
    }
  }
}
