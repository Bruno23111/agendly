import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Service,
  User,
  AvailabilityResult,
  PublicBookingRequest,
  PublicBookingResponse,
  Appointment,
  AppointmentStatus,
  DashboardMetrics,
  CustomerListResult,
  CustomerDetailResponse,
  Customer,
  ProfessionalSummary,
  ProfessionalDetailResponse,
  WorkingHoursItem
} from '../../models/models';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);

  // --- Public Booking ---

  getPublicServices(): Observable<Service[]> {
    return this.http.get<Service[]>('/api/public/services');
  }

  getPublicProfessionals(serviceId?: string): Observable<User[]> {
    let params = new HttpParams();
    if (serviceId) {
      params = params.set('serviceId', serviceId);
    }
    return this.http.get<User[]>('/api/public/professionals', { params });
  }

  getAvailability(professionalId: string, serviceId: string, date: string): Observable<AvailabilityResult> {
    const params = new HttpParams()
      .set('professionalId', professionalId)
      .set('serviceId', serviceId)
      .set('date', date);
    return this.http.get<AvailabilityResult>('/api/public/availability', { params });
  }

  createPublicAppointment(req: PublicBookingRequest): Observable<PublicBookingResponse> {
    return this.http.post<PublicBookingResponse>('/api/public/appointments', req);
  }

  // --- Admin Appointments ---

  getAdminAppointments(filter: {
    startDate?: string;
    endDate?: string;
    status?: string;
    professionalId?: string;
    customerId?: string;
  }): Observable<Appointment[]> {
    let params = new HttpParams();
    if (filter.startDate) params = params.set('startDate', filter.startDate);
    if (filter.endDate) params = params.set('endDate', filter.endDate);
    if (filter.status && filter.status !== 'ALL') params = params.set('status', filter.status);
    if (filter.professionalId) params = params.set('professionalId', filter.professionalId);
    if (filter.customerId) params = params.set('customerId', filter.customerId);

    return this.http.get<Appointment[]>('/api/admin/appointments', { params });
  }

  updateAppointmentStatus(id: string, status: AppointmentStatus): Observable<Appointment> {
    return this.http.patch<Appointment>(`/api/admin/appointments/${id}/status`, { status });
  }

  createAdminAppointment(data: {
    customerId: string;
    professionalId: string;
    serviceId: string;
    startTime: string;
    notes?: string;
  }): Observable<Appointment> {
    return this.http.post<Appointment>('/api/admin/appointments', data);
  }

  // --- Admin Services ---

  getAdminServices(): Observable<Service[]> {
    return this.http.get<Service[]>('/api/admin/services');
  }

  createService(data: Partial<Service>): Observable<Service> {
    return this.http.post<Service>('/api/admin/services', data);
  }

  updateService(id: string, data: Partial<Service>): Observable<Service> {
    return this.http.put<Service>(`/api/admin/services/${id}`, data);
  }

  deleteService(id: string): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`/api/admin/services/${id}`);
  }

  // --- Admin Customers ---

  getAdminCustomers(search = '', page = 1, limit = 20): Observable<CustomerListResult> {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<CustomerListResult>('/api/admin/customers', { params });
  }

  getCustomerDetail(id: string): Observable<CustomerDetailResponse> {
    return this.http.get<CustomerDetailResponse>(`/api/admin/customers/${id}`);
  }

  updateCustomer(id: string, data: { name: string; phone: string; email?: string }): Observable<Customer> {
    return this.http.put<Customer>(`/api/admin/customers/${id}`, data);
  }

  // --- Admin Dashboard ---

  getDashboardSummary(startDate?: string, endDate?: string): Observable<DashboardMetrics> {
    let params = new HttpParams();
    if (startDate) params = params.set('startDate', startDate);
    if (endDate) params = params.set('endDate', endDate);
    return this.http.get<DashboardMetrics>('/api/admin/dashboard/summary', { params });
  }

  // --- Admin Professionals / Specialists ---

  getAdminProfessionals(search = ''): Observable<ProfessionalSummary[]> {
    let params = new HttpParams();
    if (search.trim()) {
      params = params.set('search', search.trim());
    }
    return this.http.get<ProfessionalSummary[]>('/api/admin/professionals', { params });
  }

  getAdminProfessionalDetail(id: string): Observable<ProfessionalDetailResponse> {
    return this.http.get<ProfessionalDetailResponse>(`/api/admin/professionals/${id}`);
  }

  createAdminProfessional(data: { name: string; email: string; phone?: string; avatarUrl?: string }): Observable<User> {
    return this.http.post<User>('/api/admin/professionals', data);
  }

  updateAdminProfessional(id: string, data: { name: string; email: string; phone?: string; avatarUrl?: string; isActive: boolean }): Observable<User> {
    return this.http.put<User>(`/api/admin/professionals/${id}`, data);
  }

  updateAdminProfessionalWorkingHours(id: string, hours: WorkingHoursItem[]): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`/api/admin/professionals/${id}/working-hours`, hours);
  }
}
