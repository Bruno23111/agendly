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
  templateUrl: './admin-services.component.html',
  styleUrls: ['./admin-services.component.scss']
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
