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
  templateUrl: './admin-customers.component.html',
  styleUrls: ['./admin-customers.component.scss']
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
