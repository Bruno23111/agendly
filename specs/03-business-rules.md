# Business Rules & Unit Tests Specification - AgendaPro

## 1. Core Business Rules

### RN01: Available Slot Computation Algorithm
The availability engine generates bookable intervals for a given professional and service on a specific target calendar date.

#### Inputs:
- `ProfessionalID`: UUID
- `ServiceID`: UUID (with `duration_minutes` and `buffer_minutes`)
- `TargetDate`: Date in format `YYYY-MM-DD`
- `ExecutionTime`: `now()` in `America/Sao_Paulo` (default: system current time)

#### Step-by-Step Algorithm:
1. **Timezone Pinning**:
   - Parse `TargetDate` in `America/Sao_Paulo` (UTC-3).
   - Compute `DayOfWeek` (0 = Sunday ... 6 = Saturday).
2. **Shift & Working Hours Lookup**:
   - Query `working_hours` for the professional and day of week.
   - If no working hours found or `is_active = false`, return empty slot list `[]`.
   - Extract shift boundary `[ShiftStart, ShiftEnd]` and lunch interval `[LunchStart, LunchEnd]`.
3. **Existing Bookings Lookup**:
   - Query all appointments for `ProfessionalID` where `status != 'CANCELED'` and `start_time` falls within the target date's bounds in UTC.
   - Store existing intervals as `[AppointmentStart, AppointmentEnd + BufferMinutes]`.
4. **Interval Stepping**:
   - Let `SlotDuration = Service.DurationMinutes`.
   - Let `StepInterval = Service.DurationMinutes + Service.BufferMinutes`.
   - Set cursor `Current = ShiftStart`.
   - While `Current + SlotDuration <= ShiftEnd`:
     - Potential slot is `[Current, Current + SlotDuration]`.
     - Required occupation window is `[Current, Current + StepInterval]` (or bounded by `ShiftEnd`).
     - **Condition A (Lunch Break Collision)**: If `[Current, Current + SlotDuration]` overlaps with `[LunchStart, LunchEnd]`, reject slot.
     - **Condition B (Existing Booking Overlap)**: If `[Current, Current + SlotDuration]` overlaps with any existing booking interval `[AppStart, AppEnd]`, reject slot.
     - **Condition C (Minimum Notice - 30 minutes)**: If `TargetDate` is today in `America/Sao_Paulo` and `Current < (Now + 30 minutes)`, reject slot.
     - If all conditions pass: add slot to result list with `StartTime` (UTC), `EndTime` (UTC), and `LocalTime` (`HH:MM`).
     - Advance cursor: `Current = Current + StepInterval`.
5. **Output**: Return sorted array of available slots.

---

### RN02: Atomic Booking & Concurrency Control
To prevent race conditions, double-bookings, and phantom slots when multiple customers book simultaneously:

#### Transaction Execution Flow:
1. Open a new PostgreSQL transaction (`BEGIN`).
2. **Acquire Transaction-level Advisory Lock**:
   Execute:
   ```sql
   SELECT pg_advisory_xact_lock(hashtext('booking_lock_' || $1::text));
   ```
   *Note*: The lock key is derived from the professional's UUID. This serializes all simultaneous booking attempts for that specific professional while allowing completely concurrent bookings for different professionals.
3. **Collision Re-verification (Critical Section)**:
   Inside the lock, execute:
   ```sql
   SELECT COUNT(*) FROM appointments
   WHERE user_id = $1
     AND status != 'CANCELED'
     AND start_time < $3   -- $3 is new appointment end_time
     AND end_time > $2     -- $2 is new appointment start_time
   ```
4. **Decision**:
   - If `COUNT > 0`: Rollback transaction (`ROLLBACK`) and return domain error `ErrSlotAlreadyBooked` which translates directly to **HTTP `409 Conflict`**.
   - If `COUNT == 0`:
     - Upsert customer record (`INSERT ... ON CONFLICT (phone) DO UPDATE ... RETURNING id`).
     - Insert appointment record with `status = 'CONFIRMED'`.
     - Commit transaction (`COMMIT`).
     - The advisory lock is automatically and instantly released by PostgreSQL upon transaction termination.

---

### RN03: Dashboard Metrics & KPI Calculations
For any given date range `[StartDate 00:00:00, EndDate 23:59:59]` in `America/Sao_Paulo`:

1. **Realized Revenue (`realizedRevenueCents`)**:
   $$\text{RealizedRevenue} = \sum \text{total\_price\_cents} \quad \forall \text{ appointments with } \text{status} = 'COMPLETED'$$

2. **Expected Revenue (`expectedRevenueCents`)**:
   $$\text{ExpectedRevenue} = \sum \text{total\_price\_cents} \quad \forall \text{ appointments with } \text{status} \in \{'COMPLETED', 'CONFIRMED', 'PENDING'\}$$

3. **Cancellation Rate (`cancellationRate`)**:
   $$\text{CancellationRate} = \begin{cases} 
   0.0, & \text{if TotalAppointments} = 0 \\
   \left( \frac{\text{CanceledCount}}{\text{TotalAppointments}} \right) \times 100, & \text{otherwise}
   \end{cases}$$
   *Where $\text{TotalAppointments} = \text{Completed} + \text{Confirmed} + \text{Pending} + \text{Canceled}$.*

---

## 2. Mandatory Go Unit Test Suite

The service layer must implement tests using `github.com/stretchr/testify/assert` covering the following test cases:

| Test ID | Test Function Name | Tested Behavior | Expected Result |
| :--- | :--- | :--- | :--- |
| **UT-01** | `TestComputeSlots_EmptyDay_FullSchedule` | 08:00 to 18:00 shift, 45m duration + 15m buffer (60m step), lunch 12:00-13:00. | Generates exactly 9 slots: 08:00, 09:00, 10:00, 11:00, 13:00, 14:00, 15:00, 16:00, 17:00. |
| **UT-02** | `TestComputeSlots_LunchIntervalCollision` | Service slot starting at 11:30 with 45m duration (ends 12:15). | Slot at 11:30 is discarded due to 15m overlap with lunch (12:00-13:00). |
| **UT-03** | `TestComputeSlots_ExistingConfirmedAppointment` | Confirmed appointment existing at 14:00-14:45. | Slot at 14:00 is omitted from returned availability. |
| **UT-04** | `TestComputeSlots_CanceledAppointmentIgnored` | Canceled appointment existing at 10:00-10:45. | Slot at 10:00 remains available and present in output list. |
| **UT-05** | `TestComputeSlots_MinNoticeThirtyMinutes` | Target date is today; current simulated time is 10:15. | Slots at 08:00, 09:00, 10:00 are rejected; earliest allowed slot is $\ge 10:45$ (e.g. 11:00). |
| **UT-06** | `TestComputeSlots_TimezoneConversion` | Query date in `America/Sao_Paulo` converted to UTC storage boundary. | Local 08:00 correctly outputs UTC 11:00Z without daylight saving drift. |
| **UT-07** | `TestAtomicBooking_SimulatedLockConflict` | Two concurrent booking routines attempting to book the exact same slot on a mock transaction manager. | 1 routine succeeds (`201 Created`), 2nd routine fails with `ErrSlotAlreadyBooked` (`409 Conflict`). |
| **UT-08** | `TestDashboardMetrics_Calculations` | Given a dataset of 5 completed (R$ 500), 3 confirmed (R$ 300), 2 pending (R$ 200), and 2 canceled. | Realized = R$ 500, Expected = R$ 1.000, Total = 12, Cancellation Rate = 16.67%. |
