import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '../../core/services/auth.service';
import { AgendlyLogoComponent } from '../../shared/components/logo/agendly-logo.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, ButtonModule, AgendlyLogoComponent],
  template: `
    <div class="admin-wrapper">
      <!-- Left Sidebar (100vh height, flex-shrink: 0, internal scroll) -->
      <aside class="sidebar-container">
        <div class="flex flex-column p-3">
          <!-- Logo & Painel Badge -->
          <div class="flex align-items-center justify-content-between px-2 pt-1 pb-3 cursor-pointer" routerLink="/admin/agenda">
            <div class="flex align-items-center gap-2">
              <app-agendly-logo [iconSize]="30" fontSize="1.3rem"></app-agendly-logo>
            </div>
            <span class="badge-painel">
              Painel
            </span>
          </div>

          <!-- Section Label: MENU -->
          <div class="sidebar-section-label">
            MENU
          </div>

          <!-- Navigation Menu List -->
          <nav class="flex flex-column" style="gap: 4px;">
            <!-- 1. Agenda -->
            <a
              routerLink="/admin/agenda"
              routerLinkActive="active-nav-link"
              class="nav-link-item"
            >
              <span class="nav-icon-box">
                <i class="pi pi-calendar"></i>
              </span>
              <span class="nav-label">Agenda</span>
            </a>

            <!-- 2. Dashboard & KPIs -->
            <a
              routerLink="/admin/dashboard"
              routerLinkActive="active-nav-link"
              class="nav-link-item"
            >
              <span class="nav-icon-box">
                <i class="pi pi-chart-bar"></i>
              </span>
              <span class="nav-label">Dashboard & KPIs</span>
            </a>

            <!-- Especialistas -->
            <a
              routerLink="/admin/especialistas"
              routerLinkActive="active-nav-link"
              class="nav-link-item"
            >
              <span class="nav-icon-box">
                <i class="pi pi-id-card"></i>
              </span>
              <span class="nav-label">Especialistas</span>
            </a>

            <!-- 3. Serviços -->
            <a
              routerLink="/admin/servicos"
              routerLinkActive="active-nav-link"
              class="nav-link-item"
            >
              <span class="nav-icon-box">
                <i class="pi pi-sync"></i>
              </span>
              <span class="nav-label">Serviços</span>
            </a>

            <!-- 4. Clientes -->
            <a
              routerLink="/admin/clientes"
              routerLinkActive="active-nav-link"
              class="nav-link-item"
            >
              <span class="nav-icon-box">
                <i class="pi pi-users"></i>
              </span>
              <span class="nav-label">Clientes</span>
            </a>

            <!-- 5. Schedules -->
            <a
              routerLink="/admin/agenda"
              class="nav-link-item cursor-pointer"
            >
              <span class="nav-icon-box">
                <i class="pi pi-clock"></i>
              </span>
              <span class="nav-label">Schedules</span>
            </a>

            <!-- 6. Configurações -->
            <a
              routerLink="/admin/configuracoes"
              routerLinkActive="active-nav-link"
              class="nav-link-item cursor-pointer"
            >
              <span class="nav-icon-box">
                <i class="pi pi-cog"></i>
              </span>
              <span class="nav-label">Configurações</span>
            </a>

            <!-- 7. IA Assistant with PRO Badge -->
            <div class="nav-link-item cursor-pointer justify-content-between">
              <div class="flex align-items-center">
                <span class="nav-icon-box">
                  <i class="pi pi-sparkles" style="color: #10B981;"></i>
                </span>
                <span class="nav-label">IA Assistant</span>
              </div>
              <span class="badge-ai-feature">
                PRO
              </span>
            </div>
          </nav>
        </div>

        <!-- Sidebar Footer Actions -->
        <div class="p-3 border-top-1" style="border-color: #F1F5F9;">
          <a
            href="mailto:suporte@agendly.com"
            class="nav-link-item mb-1 text-slate-500"
          >
            <span class="nav-icon-box">
              <i class="pi pi-headphones"></i>
            </span>
            <span class="nav-label">Suporte</span>
          </a>

          <button
            type="button"
            (click)="authService.logout()"
            class="nav-link-item w-full text-left bg-transparent border-none text-slate-500 cursor-pointer"
          >
            <span class="nav-icon-box">
              <i class="pi pi-sign-out"></i>
            </span>
            <span class="nav-label">Sair (Logout)</span>
          </button>
        </div>
      </aside>

      <!-- Main Column Container (flex: 1, min-width: 0, height: 100vh, overflow: hidden) -->
      <div class="main-column">
        <!-- Modern Topbar (fixed height 60px, width: 100%, flex-shrink: 0) -->
        <header class="topbar-header">
          <!-- Left side: Quick Search Bar -->
          <div class="flex align-items-center gap-3">
            <div class="topbar-search-box relative hidden sm:flex align-items-center">
              <i class="pi pi-search absolute text-slate-400 text-xs" style="left: 12px;"></i>
              <input
                type="text"
                placeholder="Buscar clientes, consultas, horários..."
                class="topbar-search-input"
              />
            </div>
          </div>

          <!-- Right side: Notifications, Public Link & User Profile -->
          <div class="flex align-items-center gap-3">
            <!-- Notification Bell -->
            <button
              type="button"
              class="topbar-icon-btn hidden sm:flex align-items-center justify-content-center cursor-pointer relative"
              title="Notificações"
            >
              <i class="pi pi-bell text-slate-500 text-sm"></i>
              <span class="notification-indicator"></span>
            </button>

            <!-- Public Booking Pill Button -->
            <a
              routerLink="/agendar"
              target="_blank"
              class="btn-public-booking text-xs font-semibold no-underline flex align-items-center gap-1.5 transition-all"
            >
              <i class="pi pi-external-link text-xs"></i>
              <span>Ver Agendamento Público</span>
            </a>

            <!-- Vertical Divider -->
            <div class="topbar-divider"></div>

            <!-- User Profile Dropdown Pill -->
            <div class="user-profile-box flex align-items-center gap-2.5 cursor-pointer">
              <div class="text-right hidden md:block">
                <div class="font-bold text-xs" style="color: #0F172A; line-height: 1.3;">
                  {{ getDisplayUserName() }}
                </div>
                <div class="text-xs" style="color: #64748B; line-height: 1.2;">
                  {{ authService.currentUser()?.email || 'admin@demo.com' }}
                </div>
              </div>

              <!-- Avatar with Initials -->
              <div class="user-avatar-circle">
                {{ getUserInitials() }}
              </div>

              <i class="pi pi-chevron-down text-xs text-slate-400"></i>
            </div>
          </div>
        </header>

        <!-- Main View Content Area (scrolls vertically inside viewport) -->
        <main class="main-content-scroll">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100vw;
      height: 100vh;
      overflow: hidden;
    }

    .admin-wrapper {
      width: 100vw;
      max-width: 100vw;
      height: 100vh;
      max-height: 100vh;
      overflow: hidden;
      display: flex;
      background-color: #F8FAFC;
      box-sizing: border-box;
    }

    .sidebar-container {
      width: 250px;
      min-width: 250px;
      max-width: 250px;
      height: 100vh;
      max-height: 100vh;
      flex-shrink: 0;
      background-color: #ffffff;
      border-right: 1px solid #E2E8F0;
      box-shadow: 1px 0 0 rgba(15, 23, 42, 0.05);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow-y: auto;
      overflow-x: hidden;
      z-index: 20;
      box-sizing: border-box;
    }

    .main-column {
      flex: 1;
      min-width: 0;
      height: 100vh;
      max-height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-sizing: border-box;
    }

    .badge-painel {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 3px 8px;
      border-radius: 999px;
      background-color: #ECFDF5;
      color: #059669;
      border: 1px solid #A7F3D0;
    }

    .sidebar-section-label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #94A3B8;
      padding: 14px 12px 8px 12px;
    }

    .nav-link-item {
      display: flex;
      align-items: center;
      padding: 9px 12px;
      border-radius: 10px;
      text-decoration: none;
      color: #475569;
      font-size: 13.5px;
      font-weight: 500;
      transition: all 0.15s ease-in-out;

      &:hover {
        background-color: #F8FAFC;
        color: #0F172A;

        .nav-icon-box {
          color: #0F172A;
        }
      }
    }

    .active-nav-link {
      background-color: #ECFDF5 !important;
      color: #059669 !important;
      font-weight: 600 !important;

      .nav-icon-box {
        color: #059669 !important;
      }
    }

    .nav-icon-box {
      width: 24px;
      height: 24px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-right: 10px;
      color: #64748B;
      font-size: 15px;
      flex-shrink: 0;
    }

    .nav-label {
      white-space: nowrap;
    }

    .badge-ai-feature {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.04em;
      padding: 2px 7px;
      border-radius: 999px;
      background: linear-gradient(135deg, #ECFDF5 0%, #E0F2FE 100%);
      color: #059669;
      border: 1px solid #A7F3D0;
    }

    /* Topbar Styles */
    .topbar-header {
      height: 60px;
      min-height: 60px;
      max-height: 60px;
      width: 100%;
      flex-shrink: 0;
      border-bottom: 1px solid #E2E8F0;
      background-color: #FFFFFF;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.02);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 24px;
      box-sizing: border-box;
      z-index: 10;
    }

    .topbar-search-box {
      width: 320px;
      max-width: 320px;
    }

    .topbar-search-input {
      width: 100%;
      height: 36px;
      border-radius: 10px;
      border: 1px solid #E2E8F0;
      background-color: #F8FAFC;
      padding: 0 14px 0 34px;
      font-size: 12.5px;
      color: #334155;
      outline: none;
      transition: all 0.2s ease;

      &::placeholder {
        color: #94A3B8;
      }

      &:focus {
        background-color: #FFFFFF;
        border-color: #10B981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.12);
      }
    }

    .topbar-icon-btn {
      width: 36px;
      height: 36px;
      border-radius: 10px;
      border: 1px solid #E2E8F0;
      background-color: #FFFFFF;
      transition: all 0.15s ease;

      &:hover {
        background-color: #F8FAFC;
        border-color: #CBD5E1;
      }
    }

    .notification-indicator {
      position: absolute;
      top: 8px;
      right: 8px;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background-color: #10B981;
    }

    .btn-public-booking {
      padding: 8px 14px;
      border-radius: 10px;
      border: 1px solid #A7F3D0;
      background-color: #F0FDF4;
      color: #059669;
      white-space: nowrap;

      &:hover {
        background-color: #ECFDF5;
        border-color: #10B981;
        box-shadow: 0 1px 2px rgba(16, 185, 129, 0.1);
      }
    }

    .topbar-divider {
      height: 24px;
      width: 1px;
      background-color: #E2E8F0;
    }

    .user-profile-box {
      padding: 4px 8px;
      border-radius: 10px;
      transition: background-color 0.15s;

      &:hover {
        background-color: #F8FAFC;
      }
    }

    .user-avatar-circle {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background-color: #047857;
      color: #FFFFFF;
      font-weight: 700;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 0 0 2px #E2E8F0;
      flex-shrink: 0;
    }

    .main-content-scroll {
      flex: 1;
      width: 100%;
      min-width: 0;
      overflow-y: auto;
      overflow-x: hidden;
      padding: 24px 28px;
      box-sizing: border-box;
    }
  `]
})
export class AdminLayoutComponent {
  authService = inject(AuthService);

  getDisplayUserName(): string {
    const raw = this.authService.currentUser()?.name;
    if (!raw) return 'Administrador Agendly';
    return raw.replace(/AgendaPro/gi, 'Agendly');
  }

  getUserInitials(): string {
    const name = this.getDisplayUserName();
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].substring(0, 2).toUpperCase();
  }
}
