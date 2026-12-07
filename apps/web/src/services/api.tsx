// eslint-disable-next-line react-refresh/only-export-components
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

if (!API_BASE_URL) {
  throw new Error("VITE_API_BASE_URL is not configured");
}

export interface AvailableSlot {
  time: string;
  available_therapist_count: number;
}

interface SlotsResponse {
  success: boolean;
  date: string;
  duration_minutes: number;
  available_slots: AvailableSlot[];
}

export interface CreateBookingPayload {
  patient: {
    full_name: string;
    phone: string;
    email?: string;
  };
  appointment: {
    appointment_date: string;
    appointment_time: string;
    reason: string;
    duration_minutes: number;
    therapist_id?: string | null;
  };
}

export interface BookingResult {
  id: string;
  appointment_date: string;
  appointment_time: string;
  duration_minutes: number;
  status: string;
  booking_access_token: string;
  token_expires_at: string;
}

interface BookingResponse {
  success: boolean;
  message: string;
  data: BookingResult;
}


async function request<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    cache:
      options?.method === "POST" || options?.method === "PATCH"
        ? options.cache
        : "no-store",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  const responseText = await response.text();

  let result: Record<string, unknown> = {};

  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      if (response.ok) {
        throw new Error("The server returned an invalid response.");
      }
    }
  }

  if (!response.ok) {
    throw new Error(
      typeof result.message === "string"
        ? result.message
        : "Something went wrong. Please try again.",
    );
  }

  return result as T;
}


export async function getAvailableSlots(
  date: string,
  durationMinutes = 30,
): Promise<SlotsResponse> {
  const params = new URLSearchParams({
    date,
    duration_minutes: String(durationMinutes),
  });

  return request<SlotsResponse>(`/availability/slots?${params.toString()}`);
}

export async function createBooking(
  payload: CreateBookingPayload,
): Promise<BookingResponse> {
  return request<BookingResponse>("/appointments/book", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface StaffUser {
  id: string;
  email: string;
  full_name: string;
  role: "admin" | "therapist";
}

export interface StaffSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  token_type: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    user: StaffUser;
    session: StaffSession;
  };
}

export interface LoginPayload {
  email: string;
  password: string;
}

export async function staffLogin(
  payload: LoginPayload,
): Promise<LoginResponse> {
  return request<LoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface DashboardStats {
  total_appointments: number;
  pending_appointments: number;
  confirmed_appointments: number;
  active_therapists: number;
}

export interface AppointmentSummary {
  id: string;
  patient_name: string;
  patient_phone: string;
  appointment_date: string;
  appointment_time: string;
  reason: string;
  status: string;
  created_at: string;
}

export interface AppointmentsResponse {
  success: boolean;
  data: AppointmentSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export async function getDashboardStats(
  accessToken: string,
): Promise<{ success: boolean; data: DashboardStats }> {
  return request("/appointments/dashboard-stats", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export async function getRecentAppointments(
  accessToken: string,
  limit = 5,
): Promise<AppointmentsResponse> {
  return request(`/appointments?page=1&limit=${limit}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export async function getAppointments(
  accessToken: string,
  page = 1,
  limit = 10,
): Promise<AppointmentsResponse> {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return request(`/appointments?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "completed"
  | "cancellation_requested";

export interface UpdateAppointmentStatusResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    patient_id: string;
    appointment_date: string;
    appointment_time: string;
    reason: string | null;
    status: AppointmentStatus;
    created_at: string;
    updated_at: string;
  };
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: AppointmentStatus,
  accessToken: string,
): Promise<UpdateAppointmentStatusResponse> {
  return request(`/appointments/${appointmentId}/status`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ status }),
  });
}

export interface Therapist {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  specialization: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateTherapistInput {
  full_name: string;
  phone?: string;
  email?: string;
  specialization?: string;
}

export async function getTherapists(
  accessToken: string,
): Promise<Therapist[]> {
  const response = await request<{ success: boolean; data: Therapist[] }>(
    "/therapists",
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  return response.data;
}

export interface PublicTherapist {
  id: string;
  full_name: string;
  specialization: string | null;
}

export async function getPublicTherapists(): Promise<PublicTherapist[]> {
  const response = await request<{
    success: boolean;
    data: PublicTherapist[];
  }>("/therapists/public");

  return response.data;
}

export async function createTherapist(
  accessToken: string,
  data: CreateTherapistInput,
): Promise<Therapist> {
  const response = await request<{ success: boolean; data: Therapist }>(
    "/therapists",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(data),
    },
  );

  return response.data;
}

export async function updateTherapist(
  accessToken: string,
  id: string,
  data: Partial<CreateTherapistInput> & {
    is_active?: boolean;
  },
): Promise<Therapist> {
  const response = await request<{ success: boolean; data: Therapist }>(
    `/therapists/${id}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(data),
    },
  );

  return response.data;
}


// ==========================================
// THERAPIST AVAILABILITY
// ==========================================

export interface TherapistAvailability {
  id: string;
  therapist_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
  created_at: string;
  updated_at: string;
}

export interface AvailabilityResponse {
  success: boolean;
  data: TherapistAvailability[];
}

export interface SingleAvailabilityResponse {
  success: boolean;
  message: string;
  data: TherapistAvailability;
}

export interface CreateAvailabilityInput {
  therapist_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available?: boolean;
}

export type UpdateAvailabilityInput = Partial<
  Omit<CreateAvailabilityInput, "therapist_id">
>;

// GET therapist availability
export async function getTherapistAvailability(
  accessToken: string,
  therapistId: string
): Promise<AvailabilityResponse> {
  return request(
    `/availability/${therapistId}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
}

// CREATE availability
export async function createAvailability(
  accessToken: string,
  data: CreateAvailabilityInput
): Promise<SingleAvailabilityResponse> {
  return request("/availability", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(data),
  });
}

// UPDATE availability
export async function updateAvailability(
  accessToken: string,
  availabilityId: string,
  data: UpdateAvailabilityInput
): Promise<SingleAvailabilityResponse> {
  return request(`/availability/${availabilityId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(data),
  });
}

// DELETE availability
export async function deleteAvailability(
  accessToken: string,
  availabilityId: string
): Promise<{
  success: boolean;
  message: string;
}> {
  return request(`/availability/${availabilityId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });
}



export interface CalendarAppointment {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_phone: string;

  therapist_id: string | null;
  therapist_name: string | null;

  appointment_date: string;
  appointment_time: string;

  duration_minutes: number;
  reason: string | null;
  status: AppointmentStatus;
  created_at: string;
}

export interface CalendarFilters {
  start_date: string;
  end_date: string;
  therapist_id?: string;
  status?: AppointmentStatus;
}

export interface CalendarAppointmentsResponse {
  success: boolean;
  message: string;
  data: CalendarAppointment[];
}


export const getCalendarAppointments = async (
  accessToken: string,
  filters: CalendarFilters
): Promise<CalendarAppointmentsResponse> => {
  const params = new URLSearchParams({
    start_date: filters.start_date,
    end_date: filters.end_date,
  });

  if (filters.therapist_id) {
    params.append("therapist_id", filters.therapist_id);
  }

  if (filters.status) {
    params.append("status", filters.status);
  }

  return request<CalendarAppointmentsResponse>(
    `/appointments/calendar?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );
};
