# API Contracts Specification - AgendaPro

## 1. Global API Conventions

- **Base URL**: `/api`
- **Content-Type**: `application/json; charset=utf-8`
- **Date & Time Format**: ISO 8601 UTC strings (`2026-11-28T14:00:00Z`). Date filters use `YYYY-MM-DD`.
- **Standard Envelopes**:
  - Success responses return a root payload or `{ "data": ... }`.
  - Error responses follow a uniform contract:
    ```json
    {
      "error": "HUMAN_READABLE_MESSAGE",
      "code": "MACHINE_ERROR_CODE",
      "details": ["Optional field-specific validation errors"]
    }
    ```

---

## 2. Authentication Endpoints

### 2.1 Standard Login
- **Method & Path**: `POST /api/auth/login`
- **Description**: Authenticate via email and password, issuing a JWT.
- **Request Body**:
  ```json
  {
    "email": "admin@demo.com",
    "password": "Demo@123"
  }
  ```
- **Responses**:
  - `200 OK`:
    ```json
    {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": "e4b2d6a7-0e24-4f2a-89a3-5c07b4618e7d",
        "name": "Administrador AgendaPro",
        "email": "admin@demo.com",
        "role": "ADMIN"
      }
    }
    ```
  - `400 Bad Request`: Validation failure (empty email or password).
  - `401 Unauthorized`: Invalid credentials.

### 2.2 Demo Login (1-Click)
- **Method & Path**: `POST /api/auth/demo-login`
- **Description**: Authenticate instantly as the pre-configured Demo Admin without typing credentials.
- **Request Body**: `{}`
- **Responses**:
  - `200 OK`: Returns the JWT token and user profile for `admin@demo.com`.

---

## 3. Public Booking Endpoints (Unauthenticated)

### 3.1 List Public Services
- **Method & Path**: `GET /api/public/services`
- **Description**: Returns all active services where `allow_public_booking = true`.
- **Responses**:
  - `200 OK`:
    ```json
    [
      {
        "id": "7b5888d3-5246-4cb2-a7d5-827fc7a33bf2",
        "name": "Consulta Geral / Diagnóstico",
        "description": "Avaliação clínica inicial completa",
        "priceCents": 18000,
        "durationMinutes": 45,
        "bufferMinutes": 15
      }
    ]
    ```

### 3.2 List Public Professionals
- **Method & Path**: `GET /api/public/professionals`
- **Query Params**: `serviceId` (optional UUID filter)
- **Responses**:
  - `200 OK`:
    ```json
    [
      {
        "id": "6a3f1245-c1e5-48b2-b16a-93f9de272b10",
        "name": "Dra. Camila Rocha",
        "role": "PROFESSIONAL",
        "avatarUrl": "https://images.unsplash.com/photo-1594824813515-e2db5e26b1c9"
      }
    ]
    ```

### 3.3 Check Availability (Slot Calculation)
- **Method & Path**: `GET /api/public/availability`
- **Query Params**:
  - `professionalId` (UUID, required)
  - `serviceId` (UUID, required)
  - `date` (`YYYY-MM-DD`, required)
- **Description**: Computes available time slots for the given date taking working hours, lunch intervals, existing non-canceled bookings, and minimum notice (30 min) into account.
- **Responses**:
  - `200 OK`:
    ```json
    {
      "date": "2026-11-29",
      "timezone": "America/Sao_Paulo",
      "slots": [
        {
          "startTime": "2026-11-29T11:00:00Z",
          "endTime": "2026-11-29T11:45:00Z",
          "localTime": "08:00"
        },
        {
          "startTime": "2026-11-29T12:00:00Z",
          "endTime": "2026-11-29T12:45:00Z",
          "localTime": "09:00"
        }
      ]
    }
    ```
  - `400 Bad Request`: Missing query params or invalid date.

### 3.4 Create Public Appointment
- **Method & Path**: `POST /api/public/appointments`
- **Description**: Atomic reservation for a public booking. Upserts customer by WhatsApp phone number.
- **Request Body**:
  ```json
  {
    "serviceId": "7b5888d3-5246-4cb2-a7d5-827fc7a33bf2",
    "professionalId": "6a3f1245-c1e5-48b2-b16a-93f9de272b10",
    "startTime": "2026-11-29T11:00:00Z",
    "customer": {
      "name": "Mariana Silva",
      "phone": "+5511981234567",
      "email": "mariana.silva@gmail.com"
    },
    "notes": "Primeira consulta de rotina"
  }
  ```
- **Responses**:
  - `201 Created`:
    ```json
    {
      "id": "18f2d590-f008-41cf-9a99-b1dca5078d4e",
      "status": "CONFIRMED",
      "startTime": "2026-11-29T11:00:00Z",
      "endTime": "2026-11-29T11:45:00Z",
      "totalPriceCents": 18000,
      "service": {
        "id": "7b5888d3-5246-4cb2-a7d5-827fc7a33bf2",
        "name": "Consulta Geral / Diagnóstico"
      },
      "professional": {
        "id": "6a3f1245-c1e5-48b2-b16a-93f9de272b10",
        "name": "Dra. Camila Rocha"
      },
      "customer": {
        "id": "3bb8c09a-4c28-4444-a957-e68d0bb12613",
        "name": "Mariana Silva",
        "phone": "+5511981234567"
      },
      "whatsappConfirmationLink": "https://wa.me/5511999990001?text=Ol%C3%A1%2C%20gostaria%20de%20confirmar%20meu%20agendamento..."
    }
    ```
  - `400 Bad Request`: Invalid payload or invalid phone format.
  - `409 Conflict`:
    ```json
    {
      "error": "The selected time slot is no longer available. Please select another slot.",
      "code": "SLOT_ALREADY_BOOKED"
    }
    ```

---

## 4. Protected Admin Endpoints (`Authorization: Bearer <JWT>`)

### 4.1 Appointments Management
- **`GET /api/admin/appointments`**:
  - Query filters: `startDate`, `endDate`, `status`, `professionalId`.
  - Response: Array of appointments with populated customer, service, and user objects.
- **`POST /api/admin/appointments`**:
  - Create manual appointment on behalf of customer.
- **`PATCH /api/admin/appointments/{id}/status`**:
  - Request: `{ "status": "CONFIRMED" | "COMPLETED" | "CANCELED" }`
  - Response: Updated appointment entity.

### 4.2 Services Management (CRUD)
- **`GET /api/admin/services`**: Returns all services (active and inactive, public and private).
- **`POST /api/admin/services`**:
  - Request: `{ "name": "...", "description": "...", "priceCents": 15000, "durationMinutes": 45, "bufferMinutes": 15, "allowPublicBooking": true }`
- **`PUT /api/admin/services/{id}`**: Updates existing service attributes.
- **`DELETE /api/admin/services/{id}`**: Soft delete (`is_active = false`).

### 4.3 Customers Management
- **`GET /api/admin/customers`**:
  - Query filters: `search` (name, phone, email), `page`, `limit`.
- **`GET /api/admin/customers/{id}`**:
  - Returns customer profile alongside complete appointment history and total spent.
- **`PUT /api/admin/customers/{id}`**: Update customer contact information.

### 4.4 Dashboard Summary
- **Method & Path**: `GET /api/admin/dashboard/summary`
- **Query Params**: `startDate` (`YYYY-MM-DD`), `endDate` (`YYYY-MM-DD`)
- **Responses**:
  - `200 OK`:
    ```json
    {
      "realizedRevenueCents": 215000,
      "expectedRevenueCents": 380000,
      "cancellationRate": 11.76,
      "totalAppointments": 17,
      "completedCount": 8,
      "confirmedCount": 6,
      "pendingCount": 1,
      "canceledCount": 2,
      "appointmentsByDay": [
        { "date": "2026-11-23", "count": 3, "revenueCents": 54000 },
        { "date": "2026-11-24", "count": 4, "revenueCents": 72000 }
      ]
    }
    ```
