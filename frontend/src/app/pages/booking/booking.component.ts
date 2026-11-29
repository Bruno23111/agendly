import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { DatePickerModule } from 'primeng/datepicker';
import { CardModule } from 'primeng/card';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { MessageModule } from 'primeng/message';
import { SelectModule } from 'primeng/select';
import { AgendlyLogoComponent } from '../../shared/components/logo/agendly-logo.component';
import { ThemeService } from '../../core/services/theme.service';

import { ApiService } from '../../core/services/api.service';
import { Service, User, Slot, PublicBookingResponse } from '../../models/models';

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    InputTextModule,
    TextareaModule,
    DatePickerModule,
    CardModule,
    DialogModule,
    TagModule,
    ProgressSpinnerModule,
    MessageModule,
    SelectModule,
    AgendlyLogoComponent
  ],
  templateUrl: './booking.component.html',
  styleUrls: ['./booking.component.scss']
})
export class BookingComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  themeService = inject(ThemeService);

  currentStep = signal<number>(1);
  services = signal<Service[]>([]);
  professionals = signal<User[]>([]);
  loadingServices = signal(false);

  selectedService = signal<Service | null>(null);
  selectedProfessional = signal<User | null>(null);

  selectedDate: Date = new Date();
  minDate: Date = new Date();
  availableSlots = signal<Slot[]>([]);
  loadingAvailability = signal(false);
  selectedSlot = signal<Slot | null>(null);

  // Group slots by Morning / Afternoon for better UX
  morningSlots = computed(() => {
    return this.availableSlots().filter(s => {
      const hour = parseInt(s.localTime.split(':')[0], 10);
      return hour < 12;
    });
  });

  afternoonSlots = computed(() => {
    return this.availableSlots().filter(s => {
      const hour = parseInt(s.localTime.split(':')[0], 10);
      return hour >= 12;
    });
  });

  submitting = signal(false);
  errorMessage = signal<string | null>(null);

  showSuccessDialog = false;
  bookingResult = signal<PublicBookingResponse | null>(null);

  customerForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    phone: ['', [Validators.required, Validators.minLength(10)]],
    email: ['', [Validators.email]],
    notes: ['']
  });

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.loadingServices.set(true);
    this.api.getPublicServices().subscribe({
      next: (services) => {
        this.services.set(services);
        this.loadingServices.set(false);
      },
      error: () => this.loadingServices.set(false)
    });

    this.api.getPublicProfessionals().subscribe({
      next: (profs) => {
        this.professionals.set(profs);
        if (profs.length > 0) {
          this.selectedProfessional.set(profs[0]);
        }
      }
    });
  }

  selectService(svc: Service): void {
    this.selectedService.set(svc);
  }

  canGoToStep2(): boolean {
    return !!this.selectedService() && !!this.selectedProfessional();
  }

  goToStep2(): void {
    this.currentStep.set(2);
    this.fetchAvailability();
  }

  onProfessionalOrServiceChanged(): void {
    if (this.currentStep() === 2) {
      this.fetchAvailability();
    }
  }

  fetchAvailability(): void {
    const prof = this.selectedProfessional();
    const svc = this.selectedService();
    if (!prof || !svc) return;

    this.loadingAvailability.set(true);
    this.selectedSlot.set(null);
    this.errorMessage.set(null);

    const year = this.selectedDate.getFullYear();
    const month = String(this.selectedDate.getMonth() + 1).padStart(2, '0');
    const day = String(this.selectedDate.getDate()).padStart(2, '0');
    const dateStr = `${year}-${month}-${day}`;

    this.api.getAvailability(prof.id, svc.id, dateStr).subscribe({
      next: (res) => {
        this.availableSlots.set(res.slots || []);
        this.loadingAvailability.set(false);
      },
      error: (err) => {
        this.loadingAvailability.set(false);
        this.errorMessage.set(err.error?.error || 'Erro ao consultar disponibilidade.');
      }
    });
  }

  formatDisplayDate(): string {
    const day = String(this.selectedDate.getDate()).padStart(2, '0');
    const month = String(this.selectedDate.getMonth() + 1).padStart(2, '0');
    const year = this.selectedDate.getFullYear();
    return `${day}/${month}/${year}`;
  }

  confirmBooking(): void {
    if (this.customerForm.invalid || !this.selectedSlot() || !this.selectedService() || !this.selectedProfessional()) return;

    this.submitting.set(true);
    this.errorMessage.set(null);

    const val = this.customerForm.value;
    const req = {
      serviceId: this.selectedService()!.id,
      professionalId: this.selectedProfessional()!.id,
      startTime: this.selectedSlot()!.startTime,
      customer: {
        name: val.name!,
        phone: val.phone!,
        email: val.email || undefined
      },
      notes: val.notes || undefined
    };

    this.api.createPublicAppointment(req).subscribe({
      next: (res) => {
        this.submitting.set(false);
        this.bookingResult.set(res);
        this.showSuccessDialog = true;
      },
      error: (err) => {
        this.submitting.set(false);
        if (err.status === 409) {
          this.errorMessage.set('O horário selecionado acabou de ser reservado por outro cliente. Por favor, escolha outro horário.');
          this.currentStep.set(2);
          this.fetchAvailability();
        } else {
          this.errorMessage.set(err.error?.error || 'Erro ao confirmar agendamento.');
        }
      }
    });
  }

  resetFlow(): void {
    this.showSuccessDialog = false;
    this.currentStep.set(1);
    this.selectedSlot.set(null);
    this.customerForm.reset();
  }
}
