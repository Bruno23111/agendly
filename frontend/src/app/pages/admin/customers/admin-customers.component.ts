import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { DrawerModule } from 'primeng/drawer';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';

import { ApiService } from '../../../core/services/api.service';
import { CustomerSummary, CustomerDetailResponse } from '../../../models/models';

@Component({
  selector: 'app-admin-customers',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    DrawerModule,
    TagModule,
    ProgressSpinnerModule
  ],
  template: `
    <div class="flex flex-column gap-4">
      <!-- Header -->
      <div class="flex flex-column sm:flex-row justify-content-between align-items-start sm:align-items-center gap-3">
        <div>
          <h1 class="text-2xl md:text-3xl font-bold text-900 m-0 tracking-tight">Base de Clientes & Pacientes</h1>
          <p class="text-500 text-sm m-0 mt-1">Histórico completo de atendimentos, total investido e contato direto via WhatsApp.</p>
        </div>
      </div>

      <!-- Search Bar -->
      <div class="card-elevated p-3 surface-card border-round-xl flex gap-3 align-items-center shadow-sm">
        <span class="p-input-icon-left flex-1">
          <input
            type="text"
            pInputText
            class="w-full p-3 text-sm"
            placeholder="Buscar por nome, WhatsApp ou e-mail..."
            [(ngModel)]="searchQuery"
            (keyup.enter)="loadCustomers()"
          />
        </span>
        <button pButton label="Buscar" icon="pi pi-search" class="p-button-primary font-bold text-sm px-4" (click)="loadCustomers()"></button>
      </div>

      <!-- Customers Table -->
      <div class="card-elevated surface-card border-round-xl overflow-hidden shadow-sm">
        <p-table
          [value]="customers()"
          [loading]="loading()"
          [paginator]="true"
          [rows]="10"
          styleClass="p-datatable-sm"
        >
          <ng-template #header>
            <tr>
              <th>Nome do Cliente</th>
              <th>WhatsApp / Telefone</th>
              <th>E-mail</th>
              <th>Atendimentos</th>
              <th>Total Investido</th>
              <th class="text-right">Ações Rápidas</th>
            </tr>
          </ng-template>

          <ng-template #body let-row>
            <tr class="cursor-pointer hover:surface-50 transition-colors" (click)="openCustomerDetail(row.customer.id)">
              <td>
                <div class="font-bold text-900 text-sm">{{ row.customer.name }}</div>
                <div class="text-xs text-500 mt-0.5">Cadastrado em {{ formatDate(row.customer.createdAt) }}</div>
              </td>
              <td>
                <span class="font-semibold text-800 text-sm flex align-items-center gap-1.5">
                  <i class="pi pi-whatsapp text-green-600 text-sm"></i>
                  <span>{{ row.customer.phone }}</span>
                </span>
              </td>
              <td>
                <span class="text-600 text-sm">{{ row.customer.email || '—' }}</span>
              </td>
              <td>
                <span class="bg-blue-50 text-blue-700 font-bold px-2 py-0.5 border-round text-xs">
                  {{ row.totalAppointments }} consulta(s)
                </span>
              </td>
              <td>
                <span class="font-extrabold text-900 text-sm">
                  R$ {{ (row.totalSpentCents / 100).toFixed(2).replace('.', ',') }}
                </span>
              </td>
              <td class="text-right" (click)="$event.stopPropagation()">
                <div class="flex justify-content-end gap-1.5">
                  <!-- Direct WhatsApp Button -->
                  <a
                    [href]="getWhatsAppLink(row.customer.phone, row.customer.name)"
                    target="_blank"
                    class="p-button p-button-rounded p-button-text p-button-success p-button-sm no-underline"
                    title="Chamar no WhatsApp"
                  >
                    <i class="pi pi-whatsapp text-lg"></i>
                  </a>

                  <!-- View History Button -->
                  <button
                    pButton
                    icon="pi pi-history"
                    class="p-button-rounded p-button-text p-button-secondary p-button-sm"
                    title="Ver Histórico Completo"
                    (click)="openCustomerDetail(row.customer.id)"
                  ></button>
                </div>
              </td>
            </tr>
          </ng-template>

          <ng-template #emptymessage>
            <tr>
              <td colspan="6" class="text-center p-6 text-500">
                <i class="pi pi-users text-4xl mb-2 block text-300"></i>
                Nenhum cliente encontrado.
              </td>
            </tr>
          </ng-template>
        </p-table>
      </div>

      <!-- Customer Detail Drawer / Sidebar -->
      <p-drawer
        [(visible)]="showDrawer"
        position="right"
        [style]="{ width: '92vw', maxWidth: '480px' }"
        styleClass="shadow-2xl"
      >
        <ng-template #header>
          <div class="font-bold text-lg text-900 tracking-tight">Histórico do Paciente</div>
        </ng-template>

        @if (loadingDetail()) {
          <div class="text-center py-6">
            <p-progressSpinner strokeWidth="4" styleClass="w-3rem h-3rem"></p-progressSpinner>
          </div>
        } @else if (customerDetail()) {
          <div class="flex flex-column gap-4 pt-2">
            <!-- Profile Card -->
            <div class="surface-50 border-1 surface-border p-4 border-round-2xl">
              <div class="w-3rem h-3rem border-circle bg-primary-100 text-primary flex align-items-center justify-content-center text-lg font-bold mb-2">
                <i class="pi pi-user"></i>
              </div>
              <h3 class="text-xl font-bold text-900 m-0 mb-1">{{ customerDetail()?.customer?.name }}</h3>
              <div class="text-xs text-600 mb-3 flex align-items-center gap-1.5">
                <i class="pi pi-whatsapp text-green-600"></i>
                <span>{{ customerDetail()?.customer?.phone }}</span>
              </div>
              <div class="flex justify-content-between pt-3 border-top-1 surface-border text-sm">
                <span class="text-600 font-medium">Total Investido em Saúde/Serviços:</span>
                <span class="font-extrabold text-primary text-base">R$ {{ ((customerDetail()?.totalSpentCents || 0) / 100).toFixed(2).replace('.', ',') }}</span>
              </div>
            </div>

            <!-- Appointments Timeline List -->
            <div>
              <h4 class="text-sm font-bold uppercase text-600 tracking-wider mb-3">Histórico Cronológico de Atendimentos</h4>
              @if (customerDetail()?.appointments?.length === 0) {
                <div class="p-4 text-center surface-50 border-round-xl text-500 text-xs">
                  Nenhuma consulta registrada para este cliente.
                </div>
              } @else {
                <div class="flex flex-column gap-2.5">
                  @for (appt of customerDetail()?.appointments; track appt.id) {
                    <div class="p-3.5 border-round-xl border-1 surface-card border-200 shadow-sm">
                      <div class="flex justify-content-between align-items-start mb-1.5">
                        <span class="font-bold text-900 text-sm">{{ appt.service?.name }}</span>
                        <p-tag [value]="appt.status" [severity]="getStatusSeverity(appt.status)" [rounded]="true"></p-tag>
                      </div>
                      <div class="text-xs text-500 mb-1 flex align-items-center gap-1">
                        <i class="pi pi-calendar text-xs text-primary"></i>
                        <span>{{ formatDateTime(appt.startTime) }}</span>
                      </div>
                      <div class="text-xs text-600">
                        Atendido por: <strong>{{ appt.user?.name }}</strong>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        }
      </p-drawer>
    </div>
  `
})
export class AdminCustomersComponent implements OnInit {
  private api = inject(ApiService);

  customers = signal<CustomerSummary[]>([]);
  loading = signal(false);
  searchQuery = '';

  showDrawer = false;
  loadingDetail = signal(false);
  customerDetail = signal<CustomerDetailResponse | null>(null);

  ngOnInit(): void {
    this.loadCustomers();
  }

  loadCustomers(): void {
    this.loading.set(true);
    this.api.getAdminCustomers(this.searchQuery).subscribe({
      next: (res) => {
        this.customers.set(res.customers || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openCustomerDetail(id: string): void {
    this.showDrawer = true;
    this.loadingDetail.set(true);
    this.api.getCustomerDetail(id).subscribe({
      next: (detail) => {
        this.customerDetail.set(detail);
        this.loadingDetail.set(false);
      },
      error: () => this.loadingDetail.set(false)
    });
  }

  getWhatsAppLink(phone: string, name: string): string {
    const cleanPhone = phone.replace(/\D/g, '');
    const text = encodeURIComponent(`Olá ${name}, tudo bem? Aqui é da equipe Agendly.`);
    return `https://wa.me/${cleanPhone}?text=${text}`;
  }

  formatDate(isoString?: string): string {
    if (!isoString) return '—';
    const d = new Date(isoString);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  }

  formatDateTime(isoString: string): string {
    const d = new Date(isoString);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${d.getFullYear()} às ${hours}:${minutes}`;
  }

  getStatusSeverity(status: string): 'success' | 'warn' | 'info' | 'danger' {
    switch (status) {
      case 'CONFIRMED': return 'success';
      case 'PENDING': return 'warn';
      case 'COMPLETED': return 'info';
      case 'CANCELED': return 'danger';
      default: return 'info';
    }
  }
}
