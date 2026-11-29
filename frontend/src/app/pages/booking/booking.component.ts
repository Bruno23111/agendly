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
  template: `
    <div class="booking-page min-h-screen py-5 px-3 md:px-6">
      <!-- Container -->
      <div class="max-w-40rem mx-auto">
        <!-- Top Navigation / Brand Header -->
        <header class="flex align-items-center justify-content-between mb-4 pb-3 border-bottom-1 surface-border">
          <div class="cursor-pointer" routerLink="/">
            <app-agendly-logo [iconSize]="36" fontSize="1.35rem" [subtitle]="true"></app-agendly-logo>
          </div>
          <a routerLink="/login" class="text-xs font-semibold text-700 hover:text-primary transition-colors no-underline flex align-items-center gap-1.5 px-3 py-1.5 border-round-pill surface-100 border-1 surface-border hover:surface-200">
            <i class="pi pi-lock text-xs"></i> Painel da Clínica
          </a>
        </header>

        <!-- Step Indicator Wizard -->
        <div class="card-elevated p-2 md:p-3 mb-4 surface-card border-round-xl flex justify-content-between align-items-center shadow-sm">
          <!-- Step 1 -->
          <div class="flex-1 flex align-items-center gap-2 px-2 py-1 border-round-lg cursor-pointer transition-all"
            [ngClass]="currentStep() === 1 ? 'bg-primary-50 text-primary font-bold' : ''"
            (click)="currentStep.set(1)">
            <span class="w-2rem h-2rem border-circle flex align-items-center justify-content-center text-xs font-bold transition-all shadow-sm"
              [ngClass]="currentStep() >= 1 ? 'bg-primary text-white' : 'surface-200 text-600'">1</span>
            <span class="text-xs md:text-sm font-semibold" [ngClass]="currentStep() >= 1 ? 'text-900' : 'text-500'">Serviço</span>
          </div>

          <i class="pi pi-angle-right text-300 text-xs px-1"></i>

          <!-- Step 2 -->
          <div class="flex-1 flex align-items-center gap-2 px-2 py-1 border-round-lg cursor-pointer transition-all"
            [ngClass]="currentStep() === 2 ? 'bg-primary-50 text-primary font-bold' : ''"
            (click)="canGoToStep2() ? currentStep.set(2) : null">
            <span class="w-2rem h-2rem border-circle flex align-items-center justify-content-center text-xs font-bold transition-all shadow-sm"
              [ngClass]="currentStep() >= 2 ? 'bg-primary text-white' : 'surface-200 text-600'">2</span>
            <span class="text-xs md:text-sm font-semibold" [ngClass]="currentStep() >= 2 ? 'text-900' : 'text-500'">Data & Hora</span>
          </div>

          <i class="pi pi-angle-right text-300 text-xs px-1"></i>

          <!-- Step 3 -->
          <div class="flex-1 flex align-items-center gap-2 px-2 py-1 border-round-lg transition-all"
            [ngClass]="currentStep() === 3 ? 'bg-primary-50 text-primary font-bold' : ''">
            <span class="w-2rem h-2rem border-circle flex align-items-center justify-content-center text-xs font-bold transition-all shadow-sm"
              [ngClass]="currentStep() === 3 ? 'bg-primary text-white' : 'surface-200 text-600'">3</span>
            <span class="text-xs md:text-sm font-semibold" [ngClass]="currentStep() === 3 ? 'text-900' : 'text-500'">Confirmação</span>
          </div>
        </div>

        @if (errorMessage()) {
          <div class="mb-4">
            <p-message severity="error" [text]="errorMessage()!" styleClass="w-full"></p-message>
          </div>
        }

        <!-- STEP 1: Service & Professional Selection -->
        @if (currentStep() === 1) {
          <div class="card-elevated p-4 md:p-5 surface-card border-round-2xl shadow-md">
            <div class="mb-4">
              <h2 class="text-xl md:text-2xl font-bold text-900 m-0 tracking-tight">Escolha o Profissional e o Procedimento</h2>
              <p class="text-500 text-sm mt-1 m-0">Selecione quem irá lhe atender e o serviço desejado.</p>
            </div>

            <!-- Professional Selection Cards -->
            <div class="mb-4">
              <label class="block font-bold text-xs uppercase text-600 mb-2">Selecione o Especialista</label>
              <div class="grid grid-nogutter gap-2">
                @for (prof of professionals(); track prof.id) {
                  <div
                    class="col p-3 border-round-xl border-1 cursor-pointer transition-all flex align-items-center gap-3"
                    [ngClass]="selectedProfessional()?.id === prof.id ? 'border-primary bg-primary-50 shadow-sm' : 'border-200 surface-card hover:surface-50'"
                    (click)="selectedProfessional.set(prof); onProfessionalOrServiceChanged()"
                  >
                    <div class="w-3rem h-3rem border-circle overflow-hidden surface-200 flex-shrink-0 border-2 border-white shadow-sm flex align-items-center justify-content-center">
                      @if (prof.avatarUrl) {
                        <img [src]="prof.avatarUrl" [alt]="prof.name" class="w-full h-full object-cover" />
                      } @else {
                        <i class="pi pi-user text-primary text-lg"></i>
                      }
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="font-bold text-sm text-900 text-truncate">{{ prof.name }}</div>
                      <div class="text-xs text-500">Atendimento presencial</div>
                    </div>
                    @if (selectedProfessional()?.id === prof.id) {
                      <i class="pi pi-check-circle text-primary text-lg"></i>
                    }
                  </div>
                }
              </div>
            </div>

            <!-- Service Selection Grid -->
            <div class="mb-4">
              <label class="block font-bold text-xs uppercase text-600 mb-2">Serviço Disponível</label>
              @if (loadingServices()) {
                <div class="text-center py-5">
                  <p-progressSpinner strokeWidth="4" styleClass="w-3rem h-3rem"></p-progressSpinner>
                </div>
              } @else {
                <div class="flex flex-column gap-3">
                  @for (svc of services(); track svc.id) {
                    <div
                      class="service-item p-3 md:p-4 border-round-xl border-1 cursor-pointer transition-all relative overflow-hidden"
                      [ngClass]="selectedService()?.id === svc.id ? 'selected-service border-primary bg-primary-50 shadow-sm' : 'border-200 surface-card hover:surface-50 hover:border-300'"
                      (click)="selectService(svc)"
                    >
                      <div class="flex justify-content-between align-items-start gap-3">
                        <div class="flex-1">
                          <div class="flex align-items-center gap-2 mb-1">
                            <span class="font-bold text-900 text-base">{{ svc.name }}</span>
                            @if (selectedService()?.id === svc.id) {
                              <span class="bg-primary text-white text-xs px-2 py-0.5 border-round-pill font-bold">Selecionado</span>
                            }
                          </div>
                          <p class="text-600 text-sm m-0 mb-3 line-height-3">{{ svc.description }}</p>

                          <div class="flex flex-wrap align-items-center gap-2">
                            <span class="inline-flex align-items-center gap-1 text-xs text-700 bg-white border-1 surface-border px-2.5 py-1 border-round-md font-medium">
                              <i class="pi pi-clock text-xs text-primary"></i> {{ svc.durationMinutes }} min de atendimento
                            </span>
                            @if (svc.bufferMinutes > 0) {
                              <span class="inline-flex align-items-center gap-1 text-xs text-500 bg-white border-1 surface-border px-2.5 py-1 border-round-md">
                                <i class="pi pi-shield text-xs"></i> +{{ svc.bufferMinutes }} min preparação
                              </span>
                            }
                          </div>
                        </div>

                        <!-- Price Tag -->
                        <div class="text-right flex-shrink-0">
                          <span class="text-xs text-500 block mb-0.5">Valor</span>
                          <span class="font-extrabold text-primary text-lg md:text-xl tracking-tight">
                            R$ {{ (svc.priceCents / 100).toFixed(2).replace('.', ',') }}
                          </span>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Footer Action -->
            <div class="flex justify-content-end pt-3 border-top-1 surface-border">
              <button
                pButton
                label="Próximo: Escolher Horário"
                icon="pi pi-arrow-right"
                iconPos="right"
                class="p-button-primary px-4 py-3 font-bold text-sm shadow-sm"
                [disabled]="!canGoToStep2()"
                (click)="goToStep2()"
              ></button>
            </div>
          </div>
        }

        <!-- STEP 2: Date & Available Slots -->
        @if (currentStep() === 2) {
          <div class="card-elevated p-4 md:p-5 surface-card border-round-2xl shadow-md">
            <div class="mb-4">
              <h2 class="text-xl md:text-2xl font-bold text-900 m-0 tracking-tight">Escolha o Dia e Horário</h2>
              <p class="text-500 text-sm mt-1 m-0">
                Atendimento com <strong>{{ selectedProfessional()?.name }}</strong> para <strong>{{ selectedService()?.name }}</strong>.
              </p>
            </div>

            <!-- Inline Calendar -->
            <div class="flex flex-column align-items-center mb-4">
              <p-datepicker
                [(ngModel)]="selectedDate"
                [inline]="true"
                [minDate]="minDate"
                dateFormat="dd/mm/yy"
                (onSelect)="fetchAvailability()"
                styleClass="w-full border-1 border-200 border-round-xl shadow-sm"
              ></p-datepicker>
            </div>

            <!-- Available Slots Display -->
            <div class="mb-4">
              <div class="flex justify-content-between align-items-center mb-3">
                <label class="font-bold text-xs uppercase text-600 m-0">Horários Disponíveis em {{ formatDisplayDate() }}</label>
                @if (availableSlots().length > 0) {
                  <span class="text-xs text-primary font-bold">{{ availableSlots().length }} opções encontradas</span>
                }
              </div>

              @if (loadingAvailability()) {
                <div class="text-center py-5 border-round-xl surface-50">
                  <p-progressSpinner strokeWidth="4" styleClass="w-2.5rem h-2.5rem"></p-progressSpinner>
                  <p class="text-500 text-xs mt-2 font-medium">Consultando agenda em tempo real...</p>
                </div>
              } @else if (availableSlots().length === 0) {
                <div class="p-4 text-center border-round-xl surface-50 border-1 border-dashed border-300 text-600">
                  <i class="pi pi-calendar-times text-3xl text-400 mb-2 block"></i>
                  <span class="font-bold text-sm block text-800">Nenhum horário livre nesta data</span>
                  <p class="text-xs text-500 m-0 mt-1">Experimente clicar em outro dia no calendário acima.</p>
                </div>
              } @else {
                <!-- Morning slots -->
                @if (morningSlots().length > 0) {
                  <div class="mb-3">
                    <span class="text-xs font-bold text-500 flex align-items-center gap-1 mb-2">
                      <i class="pi pi-sun text-orange-500"></i> Manhã
                    </span>
                    <div class="grid grid-nogutter gap-2">
                      @for (slot of morningSlots(); track slot.startTime) {
                        <button
                          type="button"
                          class="slot-chip p-2.5 px-3 border-round-lg border-1 cursor-pointer font-bold text-sm flex align-items-center justify-content-center"
                          [ngClass]="selectedSlot()?.startTime === slot.startTime ? 'bg-primary text-white border-primary shadow-sm' : 'surface-card text-700 border-200 hover:border-primary hover:text-primary'"
                          (click)="selectedSlot.set(slot)"
                        >
                          {{ slot.localTime }}
                        </button>
                      }
                    </div>
                  </div>
                }

                <!-- Afternoon / Evening slots -->
                @if (afternoonSlots().length > 0) {
                  <div>
                    <span class="text-xs font-bold text-500 flex align-items-center gap-1 mb-2">
                      <i class="pi pi-moon text-indigo-500"></i> Tarde & Noite
                    </span>
                    <div class="grid grid-nogutter gap-2">
                      @for (slot of afternoonSlots(); track slot.startTime) {
                        <button
                          type="button"
                          class="slot-chip p-2.5 px-3 border-round-lg border-1 cursor-pointer font-bold text-sm flex align-items-center justify-content-center"
                          [ngClass]="selectedSlot()?.startTime === slot.startTime ? 'bg-primary text-white border-primary shadow-sm' : 'surface-card text-700 border-200 hover:border-primary hover:text-primary'"
                          (click)="selectedSlot.set(slot)"
                        >
                          {{ slot.localTime }}
                        </button>
                      }
                    </div>
                  </div>
                }
              }
            </div>

            <!-- Footer Navigation -->
            <div class="flex justify-content-between pt-3 border-top-1 surface-border">
              <button
                pButton
                label="Voltar"
                icon="pi pi-arrow-left"
                class="p-button-text p-button-secondary font-bold text-sm"
                (click)="currentStep.set(1)"
              ></button>
              <button
                pButton
                label="Próximo: Meus Dados"
                icon="pi pi-arrow-right"
                iconPos="right"
                class="p-button-primary px-4 py-3 font-bold text-sm shadow-sm"
                [disabled]="!selectedSlot()"
                (click)="currentStep.set(3)"
              ></button>
            </div>
          </div>
        }

        <!-- STEP 3: Customer Identification & Confirm -->
        @if (currentStep() === 3) {
          <div class="card-elevated p-4 md:p-5 surface-card border-round-2xl shadow-md">
            <div class="mb-4">
              <h2 class="text-xl md:text-2xl font-bold text-900 m-0 tracking-tight">Finalizar Agendamento</h2>
              <p class="text-500 text-sm mt-1 m-0">Informe seus dados para garantirmos o seu horário.</p>
            </div>

            <!-- Summary Card -->
            <div class="surface-50 border-1 border-primary-100 border-round-xl p-3 md:p-4 mb-4 shadow-sm">
              <div class="flex align-items-center justify-content-between mb-2">
                <span class="text-xs font-bold uppercase text-primary tracking-wider">Resumo do Horário</span>
                <span class="bg-green-100 text-green-700 text-xs px-2 py-0.5 border-round-pill font-bold">Horário Reservado</span>
              </div>

              <div class="flex flex-column gap-1.5 text-sm">
                <div class="flex justify-content-between">
                  <span class="text-600">Serviço:</span>
                  <strong class="text-900">{{ selectedService()?.name }}</strong>
                </div>
                <div class="flex justify-content-between">
                  <span class="text-600">Profissional:</span>
                  <strong class="text-900">{{ selectedProfessional()?.name }}</strong>
                </div>
                <div class="flex justify-content-between">
                  <span class="text-600">Data e Hora:</span>
                  <strong class="text-primary">{{ formatDisplayDate() }} às {{ selectedSlot()?.localTime }}</strong>
                </div>
                <div class="flex justify-content-between pt-2 mt-1 border-top-1 surface-border">
                  <span class="font-bold text-700">Total a pagar:</span>
                  <span class="font-extrabold text-900 text-lg">R$ {{ ((selectedService()?.priceCents || 0) / 100).toFixed(2).replace('.', ',') }}</span>
                </div>
              </div>
            </div>

            <!-- Customer Form -->
            <form [formGroup]="customerForm" (ngSubmit)="confirmBooking()">
              <div class="field mb-3">
                <label for="name" class="block font-semibold text-700 text-xs uppercase mb-1">Seu Nome Completo *</label>
                <input id="name" type="text" pInputText class="w-full p-3 text-sm" placeholder="Ex: Mariana Silva" formControlName="name" />
              </div>

              <div class="field mb-3">
                <label for="phone" class="block font-semibold text-700 text-xs uppercase mb-1">WhatsApp / Telefone Celular *</label>
                <div class="p-input-icon-left w-full">
                  <input id="phone" type="text" pInputText class="w-full p-3 text-sm" placeholder="(11) 98123-4567" formControlName="phone" />
                </div>
                <small class="text-500 text-xs mt-1 block">
                  <i class="pi pi-whatsapp text-green-600"></i> Enviaremos a confirmação e lembretes por este número.
                </small>
              </div>

              <div class="field mb-3">
                <label for="email" class="block font-semibold text-700 text-xs uppercase mb-1">E-mail (opcional)</label>
                <input id="email" type="email" pInputText class="w-full p-3 text-sm" placeholder="seu.email@exemplo.com" formControlName="email" />
              </div>

              <div class="field mb-4">
                <label for="notes" class="block font-semibold text-700 text-xs uppercase mb-1">Observações ou Queixa Inicial (opcional)</label>
                <textarea id="notes" pTextarea rows="2" class="w-full p-3 text-sm" placeholder="Ex: Primeira consulta, dor no dente, etc." formControlName="notes"></textarea>
              </div>

              <div class="flex justify-content-between pt-3 border-top-1 surface-border">
                <button pButton type="button" label="Voltar" icon="pi pi-arrow-left" class="p-button-text p-button-secondary font-bold text-sm" (click)="currentStep.set(2)"></button>
                <button
                  pButton
                  type="submit"
                  label="Confirmar Agendamento"
                  icon="pi pi-check"
                  class="btn-whatsapp px-4 py-3 font-bold text-sm border-round-lg shadow-md"
                  [disabled]="customerForm.invalid"
                  [loading]="submitting()"
                ></button>
              </div>
            </form>
          </div>
        }
      </div>

      <!-- SUCCESS MODAL -->
      <p-dialog
        [(visible)]="showSuccessDialog"
        [modal]="true"
        [closable]="false"
        [style]="{ width: '92vw', maxWidth: '440px' }"
        styleClass="border-round-2xl overflow-hidden shadow-2xl"
      >
        <div class="text-center p-3 md:p-4">
          <div class="w-4rem h-4rem border-circle bg-green-100 text-green-600 flex align-items-center justify-content-center mx-auto mb-3 shadow-sm">
            <i class="pi pi-check-circle text-4xl"></i>
          </div>
          <h2 class="text-2xl font-bold text-900 m-0 mb-1 tracking-tight">Agendamento Garantido!</h2>
          <p class="text-500 text-xs mb-4">Seu horário foi reservado com sucesso no sistema.</p>

          <div class="surface-50 border-1 surface-border border-round-xl p-3 text-left mb-4 text-xs flex flex-column gap-1.5">
            <div><span class="text-600">Profissional:</span> <strong>{{ bookingResult()?.professional?.name }}</strong></div>
            <div><span class="text-600">Serviço:</span> <strong>{{ bookingResult()?.service?.name }}</strong></div>
            <div><span class="text-600">Cliente:</span> <strong>{{ bookingResult()?.customer?.name }}</strong></div>
          </div>

          <div class="flex flex-column gap-2">
            <a
              [href]="bookingResult()?.whatsappConfirmationLink"
              target="_blank"
              class="btn-whatsapp p-3 border-round-lg flex align-items-center justify-content-center gap-2 text-decoration-none font-bold text-sm shadow-md"
            >
              <i class="pi pi-whatsapp text-xl"></i>
              <span>Confirmar no WhatsApp</span>
            </a>
            <button
              pButton
              type="button"
              label="Fazer Outro Agendamento"
              class="p-button-text p-button-secondary text-xs font-semibold mt-1"
              (click)="resetFlow()"
            ></button>
          </div>
        </div>
      </p-dialog>
    </div>
  `,
  styles: [`
    .booking-page {
      background: radial-gradient(circle at 50% 0%, rgba(37, 99, 235, 0.04) 0%, transparent 60%),
                  #f8fafc;
    }
    .service-item {
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
    }
    .selected-service {
      border-color: #2563eb !important;
      background: #eff6ff !important;
    }
  `]
})
export class BookingComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);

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
