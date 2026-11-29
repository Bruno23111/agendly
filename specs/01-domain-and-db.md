# Domain Models & Database Specification - AgendaPro

## 1. Domain Entities & Go Structs

### 1.1 User & Roles
Represents platform operators, system administrators, and service professionals.
```go
package domain

import (
	"time"
	"github.com/google/uuid"
)

type UserRole string

const (
	RoleAdmin        UserRole = "ADMIN"
	RoleProfessional UserRole = "PROFESSIONAL"
)

type User struct {
	ID           uuid.UUID `json:"id"`
	Name         string    `json:"name"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	Role         UserRole  `json:"role"`
	AvatarURL    *string   `json:"avatarUrl,omitempty"`
	Phone        *string   `json:"phone,omitempty"`
	IsActive     bool      `json:"isActive"`
	CreatedAt    time.Time `json:"createdAt"`
	UpdatedAt    time.Time `json:"updatedAt"`
}
```

### 1.2 Service
Services offered by professionals to clients, with duration, transition buffer, and public visibility toggle.
```go
package domain

import (
	"time"
	"github.com/google/uuid"
)

type Service struct {
	ID                 uuid.UUID `json:"id"`
	Name               string    `json:"name"`
	Description        string    `json:"description"`
	PriceCents         int       `json:"priceCents"`          // Stored in cents (e.g. 15000 = R$ 150,00)
	DurationMinutes    int       `json:"durationMinutes"`     // Active execution time
	BufferMinutes      int       `json:"bufferMinutes"`       // Rest / cleanup interval after service
	AllowPublicBooking bool      `json:"allowPublicBooking"`  // Visible in public booking flow
	IsActive           bool      `json:"isActive"`
	CreatedAt          time.Time `json:"createdAt"`
	UpdatedAt          time.Time `json:"updatedAt"`
}

func (s *Service) TotalSlotMinutes() int {
	return s.DurationMinutes + s.BufferMinutes
}
```

### 1.3 Working Hours
Defines the weekly availability schedule for each professional, including lunch breaks.
```go
package domain

import (
	"time"
	"github.com/google/uuid"
)

type DayOfWeek int // 0 = Sunday, 1 = Monday, ..., 6 = Saturday

type WorkingHours struct {
	ID         uuid.UUID `json:"id"`
	UserID     uuid.UUID `json:"userId"`
	DayOfWeek  DayOfWeek `json:"dayOfWeek"`
	StartTime  string    `json:"startTime"`  // Format "08:00"
	EndTime    string    `json:"endTime"`    // Format "18:00"
	LunchStart *string   `json:"lunchStart"` // Format "12:00"
	LunchEnd   *string   `json:"lunchEnd"`   // Format "13:00"
	IsActive   bool      `json:"isActive"`
}
```

### 1.4 Customer
End-clients booking appointments. Identified uniquely by their WhatsApp-enabled mobile phone number.
```go
package domain

import (
	"time"
	"github.com/google/uuid"
)

type Customer struct {
	ID        uuid.UUID `json:"id"`
	Name      string    `json:"name"`
	Phone     string    `json:"phone"` // Unique WhatsApp formatted number (e.g. "+5511999998888")
	Email     *string   `json:"email,omitempty"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}
```

### 1.5 Appointment
The core schedule booking linking customer, professional, and service.
```go
package domain

import (
	"time"
	"github.com/google/uuid"
)

type AppointmentStatus string

const (
	StatusPending   AppointmentStatus = "PENDING"
	StatusConfirmed AppointmentStatus = "CONFIRMED"
	StatusCompleted AppointmentStatus = "COMPLETED"
	StatusCanceled  AppointmentStatus = "CANCELED"
)

type Appointment struct {
	ID              uuid.UUID         `json:"id"`
	CustomerID      uuid.UUID         `json:"customerId"`
	UserID          uuid.UUID         `json:"userId"`          // Professional ID
	ServiceID       uuid.UUID         `json:"serviceId"`
	StartTime       time.Time         `json:"startTime"`       // UTC
	EndTime         time.Time         `json:"endTime"`         // UTC (StartTime + Service.DurationMinutes)
	Status          AppointmentStatus `json:"status"`
	TotalPriceCents int               `json:"totalPriceCents"`
	Notes           *string           `json:"notes,omitempty"`
	CreatedAt       time.Time         `json:"createdAt"`
	UpdatedAt       time.Time         `json:"updatedAt"`

	// Joined relations for presentation
	Customer *Customer `json:"customer,omitempty"`
	User     *User     `json:"user,omitempty"`
	Service  *Service  `json:"service,omitempty"`
}
```

---

## 2. PostgreSQL 16 DDL Schema

```sql
-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('ADMIN', 'PROFESSIONAL')),
    avatar_url TEXT,
    phone VARCHAR(30),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Table: services
CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    buffer_minutes INTEGER NOT NULL DEFAULT 0 CHECK (buffer_minutes >= 0),
    allow_public_booking BOOLEAN NOT NULL DEFAULT true,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Table: working_hours
CREATE TABLE working_hours (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    lunch_start TIME,
    lunch_end TIME,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    CONSTRAINT uq_user_day UNIQUE (user_id, day_of_week),
    CONSTRAINT chk_times CHECK (start_time < end_time),
    CONSTRAINT chk_lunch CHECK (
        (lunch_start IS NULL AND lunch_end IS NULL) OR
        (lunch_start IS NOT NULL AND lunch_end IS NOT NULL AND lunch_start < lunch_end AND lunch_start > start_time AND lunch_end < end_time)
    )
);

-- Table: customers
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(30) UNIQUE NOT NULL,
    email VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Table: appointments
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    service_id UUID NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELED')),
    total_price_cents INTEGER NOT NULL CHECK (total_price_cents >= 0),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    CONSTRAINT chk_appointment_times CHECK (start_time < end_time)
);

-- Performance Indexes
CREATE INDEX idx_appointments_user_times ON appointments (user_id, start_time, end_time) WHERE status != 'CANCELED';
CREATE INDEX idx_appointments_customer ON appointments (customer_id);
CREATE INDEX idx_appointments_status ON appointments (status);
CREATE INDEX idx_working_hours_user ON working_hours (user_id, day_of_week);
CREATE INDEX idx_customers_phone ON customers (phone);
```

---

## 3. Demo Seeder Specification

The database initialization is idempotent (`ON CONFLICT DO NOTHING`), auto-executed at startup:

### 3.1 Users
1. **Admin Master**:
   - Name: `Administrador AgendaPro`
   - Email: `admin@demo.com`
   - Password: `Demo@123` (bcrypt hash: `$2a$12$eAn9/fSvyWd0n1s2Wk6uDe7O8I4WcWb/XbIOmK0D0m6pZlqgYyLWe`)
   - Role: `ADMIN`
   - Phone: `+5511999990000`

2. **Professional 1**:
   - Name: `Dra. Camila Rocha`
   - Email: `camila.rocha@demo.com`
   - Role: `PROFESSIONAL`
   - Phone: `+5511999990001`
   - Working Hours: Monday to Friday (1..5), 08:00 to 18:00 with lunch 12:00 to 13:00.

3. **Professional 2**:
   - Name: `Dr. Lucas Mendes`
   - Email: `lucas.mendes@demo.com`
   - Role: `PROFESSIONAL`
   - Phone: `+5511999990002`
   - Working Hours: Tuesday to Saturday (2..6), 09:00 to 19:00 with lunch 13:00 to 14:00.

### 3.2 Services
1. **Consulta Geral / Diagnóstico**:
   - Duration: `45` min, Buffer: `15` min (Slot: 60 min)
   - Price: `R$ 180,00` (`18000` cents)
   - Public Booking: `true`
2. **Procedimento Avançado**:
   - Duration: `60` min, Buffer: `30` min (Slot: 90 min)
   - Price: `R$ 350,00` (`35000` cents)
   - Public Booking: `true`
3. **Retorno & Acompanhamento**:
   - Duration: `30` min, Buffer: `10` min (Slot: 40 min)
   - Price: `R$ 100,00` (`10000` cents)
   - Public Booking: `true`
4. **Avaliação Especial Exclusiva**:
   - Duration: `60` min, Buffer: `15` min
   - Price: `R$ 500,00` (`50000` cents)
   - Public Booking: `false` (Internal / Admin only)

### 3.3 Customers (10 Sample WhatsApp records)
| Name | Phone (WhatsApp) | Email |
| :--- | :--- | :--- |
| Mariana Silva | `+5511981234567` | `mariana.silva@gmail.com` |
| Rodrigo Albuquerque | `+5511982345678` | `rodrigo.alb@uol.com.br` |
| Beatriz Costa | `+5511983456789` | `beatriz.costa@hotmail.com` |
| Gabriel Martins | `+5511984567890` | `gabriel.martins@outlook.com` |
| Juliana Ferreira | `+5511985678901` | `ju.ferreira@yahoo.com.br` |
| Felipe Oliveira | `+5511986789012` | `felipe.oliveira@gmail.com` |
| Larissa Souza | `+5511987890123` | `larissa.souza@gmail.com` |
| Thiago Santos | `+5511988901234` | `thiago.santos@gmail.com` |
| Fernanda Lima | `+5511989012345` | `fernanda.lima@uol.com.br` |
| Marcelo Pereira | `+5511980123456` | `marcelo.pereira@empresa.com.br` |

### 3.4 Seeded Appointments (~15 records in the current week)
The seeder dynamically calculates dates relative to `date_trunc('week', now())` to guarantee that upon initial setup, the current week has realistic distribution:
- **Past days of week**: 6 `COMPLETED` appointments with `total_price_cents` filled.
- **Current day**: 3 `CONFIRMED` and 1 `PENDING` appointment across both professionals.
- **Future days of week**: 4 `CONFIRMED` appointments.
- **Across the week**: 2 `CANCELED` appointments (to test cancellation rate and available slot recovery).
