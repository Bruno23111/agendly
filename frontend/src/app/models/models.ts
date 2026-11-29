export type UserRole = 'ADMIN' | 'PROFESSIONAL';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  phone?: string;
  isActive?: boolean;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  durationMinutes: number;
  bufferMinutes: number;
  allowPublicBooking: boolean;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELED';

export interface Appointment {
  id: string;
  customerId: string;
  userId: string;
  serviceId: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  totalPriceCents: number;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;

  customer?: Customer;
  user?: User;
  service?: Service;
}

export interface Slot {
  startTime: string;
  endTime: string;
  localTime: string;
}

export interface AvailabilityResult {
  date: string;
  timezone: string;
  slots: Slot[];
}

export interface AppointmentsByDay {
  date: string;
  count: number;
  revenueCents: number;
}

export interface DashboardMetrics {
  realizedRevenueCents: number;
  expectedRevenueCents: number;
  cancellationRate: number;
  totalAppointments: number;
  completedCount: number;
  confirmedCount: number;
  pendingCount: number;
  canceledCount: number;
  appointmentsByDay: AppointmentsByDay[];
}

export interface CustomerSummary {
  customer: Customer;
  totalAppointments: number;
  totalSpentCents: number;
}

export interface CustomerListResult {
  customers: CustomerSummary[];
  totalCount: number;
}

export interface CustomerDetailResponse {
  customer: Customer;
  appointments: Appointment[];
  totalSpentCents: number;
}

export interface AuthResponse {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    avatarUrl?: string;
  };
}

export interface PublicBookingRequest {
  serviceId: string;
  professionalId: string;
  startTime: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
  };
  notes?: string;
}

export interface PublicBookingResponse {
  id: string;
  status: AppointmentStatus;
  startTime: string;
  endTime: string;
  totalPriceCents: number;
  service: {
    id: string;
    name: string;
  };
  professional: {
    id: string;
    name: string;
  };
  customer: {
    id: string;
    name: string;
    phone: string;
  };
  whatsappConfirmationLink: string;
}

export interface WorkingHoursItem {
  id?: string;
  userId?: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  lunchStart?: string | null;
  lunchEnd?: string | null;
  isActive: boolean;
}

export interface ProfessionalSummary {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  totalAppointments: number;
  activeAppointments: number;
  createdAt: string;
}

export interface ProfessionalDetailResponse {
  professional: User;
  workingHours: WorkingHoursItem[];
  appointments: Appointment[];
}
