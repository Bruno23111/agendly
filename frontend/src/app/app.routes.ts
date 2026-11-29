import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'agendar',
    loadComponent: () => import('./pages/booking/booking.component').then(m => m.BookingComponent)
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'admin',
    loadComponent: () => import('./pages/admin/admin-layout.component').then(m => m.AdminLayoutComponent),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'agenda',
        pathMatch: 'full'
      },
      {
        path: 'agenda',
        loadComponent: () => import('./pages/admin/agenda/admin-agenda.component').then(m => m.AdminAgendaComponent)
      },
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/admin/dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent)
      },
      {
        path: 'servicos',
        loadComponent: () => import('./pages/admin/services/admin-services.component').then(m => m.AdminServicesComponent)
      },
      {
        path: 'especialistas',
        loadComponent: () => import('./pages/admin/professionals/admin-professionals.component').then(m => m.AdminProfessionalsComponent)
      },
      {
        path: 'clientes',
        loadComponent: () => import('./pages/admin/customers/admin-customers.component').then(m => m.AdminCustomersComponent)
      }
    ]
  },
  {
    path: '**',
    redirectTo: 'agendar'
  }
];
