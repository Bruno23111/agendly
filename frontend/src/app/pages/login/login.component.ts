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
import { ThemeService } from '../../core/services/theme.service';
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
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  themeService = inject(ThemeService);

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
