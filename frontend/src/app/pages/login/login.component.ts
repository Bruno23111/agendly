import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { CardModule } from 'primeng/card';
import { MessageModule } from 'primeng/message';
import { AuthService } from '../../core/services/auth.service';
import { AgendlyLogoComponent } from '../../shared/components/logo/agendly-logo.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    ButtonModule,
    InputTextModule,
    PasswordModule,
    CardModule,
    MessageModule,
    AgendlyLogoComponent
  ],
  template: `
    <div class="login-wrapper min-h-screen flex align-items-center justify-content-center p-3 relative overflow-hidden">
      <!-- Ambient Background Glow Orbs -->
      <div class="ambient-orb orb-1"></div>
      <div class="ambient-orb orb-2"></div>

      <div class="w-full max-w-28rem card-elevated p-5 surface-card border-round-2xl shadow-xl relative z-2">
        <!-- Logo & Header -->
        <div class="text-center mb-5">
          <div class="flex justify-content-center mb-3">
            <app-agendly-logo [iconSize]="56" fontSize="2rem" [subtitle]="true"></app-agendly-logo>
          </div>
          <p class="text-500 text-sm m-0">Acesso ao painel administrativo e de equipe</p>
        </div>

        @if (errorMessage()) {
          <div class="mb-4">
            <p-message severity="error" [text]="errorMessage()!" styleClass="w-full"></p-message>
          </div>
        }

        <!-- 1-Click Demo Showcase Button -->
        <div class="mb-4">
          <div class="demo-box p-3 border-round-xl border-1 border-primary-200 bg-primary-50 transition-all hover:shadow-md cursor-pointer mb-2" (click)="handleDemoLogin()">
            <div class="flex align-items-center justify-content-between mb-1">
              <div class="flex align-items-center gap-2">
                <span class="w-1.5rem h-1.5rem border-circle bg-primary text-white flex align-items-center justify-content-center text-xs font-bold">
                  <i class="pi pi-bolt"></i>
                </span>
                <span class="font-bold text-primary-900 text-sm">Acesso Demonstrativo</span>
              </div>
              <span class="bg-primary text-white text-xs px-2 py-0.5 border-round-pill font-bold uppercase tracking-wider">1 Clique</span>
            </div>
            <p class="text-primary-700 text-xs m-0">Entre imediatamente como <strong>Administrador</strong> sem precisar digitar usuário e senha.</p>
          </div>

          <button
            pButton
            type="button"
            class="p-button-primary w-full flex align-items-center justify-content-center gap-2 p-3 text-sm font-bold border-round-lg shadow-sm"
            (click)="handleDemoLogin()"
            [loading]="isLoadingDemo()">
            <i class="pi pi-sign-in"></i>
            <span>Entrar com Conta Demo</span>
          </button>

          <div class="flex align-items-center my-4">
            <div class="border-top-1 surface-border flex-1"></div>
            <span class="px-3 text-400 text-xs text-uppercase font-semibold tracking-wider">ou credenciais</span>
            <div class="border-top-1 surface-border flex-1"></div>
          </div>
        </div>

        <!-- Standard Credentials Form -->
        <form [formGroup]="loginForm" (ngSubmit)="handleLogin()">
          <div class="field mb-3">
            <label for="email" class="block font-semibold text-700 text-xs uppercase mb-1">E-mail Profissional</label>
            <input
              id="email"
              type="email"
              pInputText
              class="w-full p-3 text-sm"
              placeholder="seu.email@exemplo.com"
              formControlName="email"
            />
          </div>

          <div class="field mb-4">
            <label for="password" class="block font-semibold text-700 text-xs uppercase mb-1">Senha de Acesso</label>
            <p-password
              id="password"
              formControlName="password"
              [feedback]="false"
              [toggleMask]="true"
              styleClass="w-full"
              inputStyleClass="w-full p-3 text-sm"
              placeholder="Digite sua senha"
            ></p-password>
          </div>

          <button
            pButton
            type="submit"
            label="Acessar Painel"
            icon="pi pi-arrow-right"
            iconPos="right"
            class="p-button-outlined p-button-secondary w-full p-3 text-sm font-bold"
            [disabled]="loginForm.invalid"
            [loading]="isLoadingStandard()">
          </button>
        </form>

        <div class="text-center mt-4 pt-3 border-top-1 surface-border-light">
          <a routerLink="/agendar" class="text-600 hover:text-primary transition-colors text-xs font-semibold no-underline inline-flex align-items-center gap-1">
            <i class="pi pi-arrow-left text-xs"></i> Ir para página de agendamento online
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      background: radial-gradient(circle at 10% 20%, rgba(37, 99, 235, 0.06) 0%, transparent 40%),
                  radial-gradient(circle at 90% 85%, rgba(79, 70, 229, 0.08) 0%, transparent 45%),
                  #f8fafc;
    }
    .ambient-orb {
      position: absolute;
      border-radius: 50%;
      filter: blur(80px);
      pointer-events: none;
      z-index: 1;
    }
    .orb-1 {
      width: 380px;
      height: 380px;
      background: rgba(37, 99, 235, 0.12);
      top: -100px;
      left: -100px;
    }
    .orb-2 {
      width: 420px;
      height: 420px;
      background: rgba(79, 70, 229, 0.1);
      bottom: -120px;
      right: -120px;
    }
    .brand-icon-box {
      background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%);
      box-shadow: 0 8px 16px rgba(37, 99, 235, 0.3);
    }
    .demo-box:hover {
      border-color: #2563eb !important;
      background: #eff6ff !important;
    }
  `]
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  isLoadingDemo = signal(false);
  isLoadingStandard = signal(false);
  errorMessage = signal<string | null>(null);

  loginForm = this.fb.group({
    email: ['admin@demo.com', [Validators.required, Validators.email]],
    password: ['Demo@123', [Validators.required]]
  });

  handleDemoLogin(): void {
    this.isLoadingDemo.set(true);
    this.errorMessage.set(null);

    this.authService.demoLogin().subscribe({
      next: () => {
        this.isLoadingDemo.set(false);
        this.router.navigate(['/admin/agenda']);
      },
      error: (err) => {
        this.isLoadingDemo.set(false);
        this.errorMessage.set(err.error?.error || 'Erro ao realizar login de demonstração.');
      }
    });
  }

  handleLogin(): void {
    if (this.loginForm.invalid) return;

    this.isLoadingStandard.set(true);
    this.errorMessage.set(null);

    const { email, password } = this.loginForm.value;
    this.authService.login(email!, password!).subscribe({
      next: () => {
        this.isLoadingStandard.set(false);
        this.router.navigate(['/admin/agenda']);
      },
      error: (err) => {
        this.isLoadingStandard.set(false);
        this.errorMessage.set(err.error?.error || 'E-mail ou senha incorretos.');
      }
    });
  }
}
