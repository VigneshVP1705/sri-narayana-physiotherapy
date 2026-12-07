import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Users,
  UserRound,
  X,
  Filter,
  CalendarCheck,
} from "lucide-react";

import type {
  StaffSession,
  AppointmentStatus,
  CalendarAppointment,
  Therapist,
} from "../../services/api";

import { getCalendarAppointments, getTherapists } from "../../services/api";

type CalendarView = "month" | "week" | "day";

const STATUS_OPTIONS: AppointmentStatus[] = [
  "pending",
  "confirmed",
  "completed",
  "rejected",
  "cancelled",
  "cancellation_requested",
];

function getSession(): StaffSession | null {
  try {
    const stored = sessionStorage.getItem("staff_session");
    return stored ? (JSON.parse(stored) as StaffSession) : null;
  } catch {
    return null;
  }
}

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseDate(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function startOfWeek(date: Date): Date {
  const result = new Date(date);
  const day = result.getDay();
  result.setDate(result.getDate() - (day === 0 ? 6 : day - 1));
  result.setHours(0, 0, 0, 0);
  return result;
}

function getRange(view: CalendarView, selectedDate: Date) {
  if (view === "day") {
    const date = toDateKey(selectedDate);
    return { start_date: date, end_date: date };
  }

  if (view === "week") {
    const start = startOfWeek(selectedDate);
    const end = addDays(start, 6);

    return {
      start_date: toDateKey(start),
      end_date: toDateKey(end),
    };
  }

  const start = new Date(
    selectedDate.getFullYear(),
    selectedDate.getMonth(),
    1,
  );
  const end = new Date(
    selectedDate.getFullYear(),
    selectedDate.getMonth() + 1,
    0,
  );

  return {
    start_date: toDateKey(start),
    end_date: toDateKey(end),
  };
}

function formatMonth(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function formatLongDate(date: Date): string {
  return date.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return time;
  }

  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function statusClasses(status: AppointmentStatus): string {
  switch (status) {
    case "confirmed":
      return "border-green-200 bg-green-50 text-green-700";
    case "pending":
      return "border-amber-200 bg-amber-50 text-amber-700";
    case "completed":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "rejected":
    case "cancelled":
      return "border-red-200 bg-red-50 text-red-700";
    case "cancellation_requested":
      return "border-orange-200 bg-orange-50 text-orange-700";
    default:
      return "border-gray-200 bg-gray-50 text-gray-600";
  }
}

function statusDot(status: AppointmentStatus): string {
  switch (status) {
    case "confirmed":
      return "bg-green-500";
    case "pending":
      return "bg-amber-500";
    case "completed":
      return "bg-blue-500";
    case "rejected":
    case "cancelled":
      return "bg-red-500";
    case "cancellation_requested":
      return "bg-orange-500";
    default:
      return "bg-gray-400";
  }
}

export default function AdminCalendarPage() {
  const navigate = useNavigate();

  const [view, setView] = useState<CalendarView>("week");
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [appointments, setAppointments] = useState<CalendarAppointment[]>([]);
  const [selectedAppointment, setSelectedAppointment] =
    useState<CalendarAppointment | null>(null);
const [therapists, setTherapists] = useState<Therapist[]>([]);
const [therapistsLoading, setTherapistsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [therapistFilter, setTherapistFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const session = getSession();
  const accessToken = session?.access_token;

  const range = useMemo(
    () => getRange(view, selectedDate),
    [view, selectedDate],
  );

  useEffect(() => {
    if (!accessToken) return;

    let isMounted = true;

    async function loadTherapists() {
      try {
        setTherapistsLoading(true);

        const response = await getTherapists(accessToken!);

        if (isMounted) {
          setTherapists(response);
        }
      } catch (error) {
        console.error("Unable to load therapists:", error);
      } finally {
        if (isMounted) {
          setTherapistsLoading(false);
        }
      }
    }

    void loadTherapists();

    return () => {
      isMounted = false;
    };
  }, [accessToken]);

  useEffect(() => {
    if (!accessToken) {
      navigate("/admin/login", { replace: true });
      return;
    }

    let isMounted = true;

    async function loadCalendar() {
      try {
        setLoading(true);
        setError("");

        const response = await getCalendarAppointments(accessToken!, {
          ...range,
          ...(statusFilter !== "all"
            ? { status: statusFilter as AppointmentStatus }
            : {}),
          ...(therapistFilter !== "all"
            ? { therapist_id: therapistFilter }
            : {}),
        });

        if (!isMounted) return;

        setAppointments(response.data);
      } catch (err) {
        if (!isMounted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load calendar appointments.",
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadCalendar();

    return () => {
      isMounted = false;
    };
  }, [accessToken, navigate, range, statusFilter, therapistFilter]);

  const appointmentsByDate = useMemo(() => {
    const grouped: Record<string, CalendarAppointment[]> = {};

    appointments.forEach((appointment) => {
      if (!grouped[appointment.appointment_date]) {
        grouped[appointment.appointment_date] = [];
      }

      grouped[appointment.appointment_date].push(appointment);
    });

    Object.values(grouped).forEach((items) => {
      items.sort((a, b) =>
        a.appointment_time.localeCompare(b.appointment_time),
      );
    });

    return grouped;
  }, [appointments]);

  const summary = useMemo(
    () => ({
      total: appointments.length,
      pending: appointments.filter((item) => item.status === "pending").length,
      confirmed: appointments.filter((item) => item.status === "confirmed")
        .length,
    }),
    [appointments],
  );

  const monthDays = useMemo(() => {
    const firstDay = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      1,
    );
    const mondayOffset = (firstDay.getDay() + 6) % 7;
    const gridStart = addDays(firstDay, -mondayOffset);

    return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
  }, [selectedDate]);

  const visibleWeekDays = useMemo(() => {
    const start = startOfWeek(selectedDate);
    return Array.from({ length: 7 }, (_, index) => addDays(start, index));
  }, [selectedDate]);

  function navigateDate(direction: number) {
    if (view === "month") {
      setSelectedDate(
        (current) =>
          new Date(current.getFullYear(), current.getMonth() + direction, 1),
      );
    } else if (view === "week") {
      setSelectedDate((current) => addDays(current, direction * 7));
    } else {
      setSelectedDate((current) => addDays(current, direction));
    }
  }

  function goToToday() {
    setSelectedDate(new Date());
  }

  function renderAppointment(appointment: CalendarAppointment) {
    return (
      <button
        key={appointment.id}
        type="button"
        onClick={() => setSelectedAppointment(appointment)}
        className="w-full rounded-lg border border-gray-100 bg-white p-2 text-left shadow-sm transition hover:border-[#E30613]/40 hover:shadow-md"
      >
        <div className="flex items-center gap-1.5">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${statusDot(
              appointment.status,
            )}`}
          />
          <span className="truncate text-xs font-semibold text-gray-800">
            {formatTime(appointment.appointment_time)}
          </span>
        </div>
        <p className="mt-1 truncate text-xs font-medium text-gray-700">
          {appointment.patient_name}
        </p>
        <p className="mt-1 hidden truncate text-[11px] text-gray-400 sm:block">
          {appointment.therapist_name || "Therapist not assigned"}
        </p>
      </button>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#171717]">
      <main className="mx-auto max-w-[1600px] px-4 py-7 sm:px-8 sm:py-9 lg:px-10">
        <section className="mb-7">
          <p className="text-xs font-semibold tracking-[0.18em] text-[#E30613]">
            CLINIC SCHEDULING
          </p>
          <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Your schedule, at a glance.
              </h2>
              <p className="mt-2 text-sm text-gray-500">
                View appointments, track bookings and manage your clinic day.
              </p>
            </div>
            <div className="text-sm text-gray-500">
              {formatLongDate(selectedDate)}
            </div>
          </div>
        </section>

        {/* Summary cards */}
        <section className="mb-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500">
                  Appointments in view
                </p>
                <p className="mt-2 text-3xl font-bold">
                  {loading ? "—" : summary.total}
                </p>
              </div>
              <div className="rounded-xl bg-red-50 p-3 text-[#E30613]">
                <CalendarDays size={21} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500">
                  Pending requests
                </p>
                <p className="mt-2 text-3xl font-bold">
                  {loading ? "—" : summary.pending}
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                <Clock3 size={21} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-gray-500">
                  Confirmed bookings
                </p>
                <p className="mt-2 text-3xl font-bold">
                  {loading ? "—" : summary.confirmed}
                </p>
              </div>
              <div className="rounded-xl bg-green-50 p-3 text-green-600">
                <CalendarCheck size={21} />
              </div>
            </div>
          </div>
        </section>

        {/* Calendar workspace */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-gray-100 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={goToToday}
                className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Today
              </button>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => navigateDate(-1)}
                  aria-label="Previous date range"
                  className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
                >
                  <ChevronLeft size={19} />
                </button>
                <button
                  type="button"
                  onClick={() => navigateDate(1)}
                  aria-label="Next date range"
                  className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100"
                >
                  <ChevronRight size={19} />
                </button>
              </div>

              <h3 className="ml-1 text-lg font-bold">
                {formatMonth(selectedDate)}
              </h3>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative flex items-center">
                <Filter
                  size={15}
                  className="pointer-events-none absolute left-3 text-gray-400"
                />
                <select
                  value={therapistFilter}
                  disabled={therapistsLoading}
                  onChange={(event) => setTherapistFilter(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-8 text-sm outline-none focus:border-[#E30613] sm:w-48"
                >
                  <option value="all">All therapists</option>

                  {therapists.map((therapist) => (
                    <option key={therapist.id} value={therapist.id}>
                      {therapist.full_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="relative flex items-center">
                <Filter
                  size={15}
                  className="pointer-events-none absolute left-3 text-gray-400"
                />
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-8 text-sm outline-none focus:border-[#E30613] sm:w-44"
                >
                  <option value="all">All statuses</option>
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-b border-gray-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex rounded-xl bg-gray-100 p-1">
              {(["month", "week", "day"] as CalendarView[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setView(item)}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold capitalize transition ${
                    view === item
                      ? "bg-white text-[#E30613] shadow-sm"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Pending
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                Confirmed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                Completed
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                Cancelled / rejected
              </span>
            </div>
          </div>

          {error && (
            <div className="m-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p className="font-semibold">Unable to load calendar</p>
              <p className="mt-1">{error}</p>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => (
                <div
                  key={index}
                  className="h-28 animate-pulse rounded-xl bg-gray-100"
                />
              ))}
            </div>
          ) : view === "month" ? (
            <div>
              <div className="grid grid-cols-7 border-b border-gray-100 bg-[#FAFAF9]">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                  (day) => (
                    <div
                      key={day}
                      className="px-1 py-3 text-center text-[10px] font-bold uppercase tracking-wider text-gray-400 sm:px-3 sm:text-xs"
                    >
                      {day}
                    </div>
                  ),
                )}
              </div>

              <div className="grid grid-cols-7">
                {monthDays.map((date) => {
                  const key = toDateKey(date);
                  const dayAppointments = appointmentsByDate[key] || [];
                  const isCurrentMonth =
                    date.getMonth() === selectedDate.getMonth();
                  const isToday = key === toDateKey(new Date());
                  const isSelected = key === toDateKey(selectedDate);

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setSelectedDate(date);
                        setView("day");
                      }}
                      className={`min-h-24 border-b border-r border-gray-100 p-1.5 text-left transition hover:bg-red-50/40 sm:min-h-32 sm:p-2.5 ${
                        !isCurrentMonth ? "bg-gray-50/60" : "bg-white"
                      } ${isSelected ? "bg-red-50/50" : ""}`}
                    >
                      <div className="flex justify-center sm:justify-start">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                            isToday
                              ? "bg-[#E30613] text-white"
                              : isCurrentMonth
                                ? "text-gray-700"
                                : "text-gray-300"
                          }`}
                        >
                          {date.getDate()}
                        </span>
                      </div>

                      <div className="mt-1 space-y-1">
                        {dayAppointments.slice(0, 2).map((appointment) => (
                          <div key={appointment.id} className="hidden sm:block">
                            {renderAppointment(appointment)}
                          </div>
                        ))}

                        {dayAppointments.slice(0, 3).map((appointment) => (
                          <span
                            key={appointment.id}
                            className={`mx-auto block h-1.5 w-1.5 rounded-full sm:hidden ${statusDot(
                              appointment.status,
                            )}`}
                          />
                        ))}

                        {dayAppointments.length > 2 && (
                          <p className="hidden px-1 text-[10px] font-medium text-gray-400 sm:block">
                            +{dayAppointments.length - 2} more
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : view === "week" ? (
            <div className="grid grid-cols-1 divide-y divide-gray-100 md:grid-cols-7 md:divide-x md:divide-y-0">
              {visibleWeekDays.map((date) => {
                const key = toDateKey(date);
                const dayAppointments = appointmentsByDate[key] || [];
                const isToday = key === toDateKey(new Date());

                return (
                  <div key={key} className="min-h-52 p-3 sm:p-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(date);
                        setView("day");
                      }}
                      className="mb-3 flex w-full items-center justify-between md:flex-col md:items-start"
                    >
                      <span className="text-xs font-semibold uppercase text-gray-400">
                        {date.toLocaleDateString("en-IN", {
                          weekday: "short",
                        })}
                      </span>
                      <span
                        className={`mt-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                          isToday ? "bg-[#E30613] text-white" : "text-gray-800"
                        }`}
                      >
                        {date.getDate()}
                      </span>
                    </button>

                    <div className="space-y-2">
                      {dayAppointments.length ? (
                        dayAppointments.map(renderAppointment)
                      ) : (
                        <p className="py-3 text-center text-xs text-gray-300">
                          No appointments
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-4 sm:p-6">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#E30613]">
                    Daily schedule
                  </p>
                  <h3 className="mt-1 text-xl font-bold">
                    {formatLongDate(selectedDate)}
                  </h3>
                </div>
                <div className="rounded-xl bg-red-50 p-3 text-[#E30613]">
                  <CalendarDays size={22} />
                </div>
              </div>

              {(appointmentsByDate[toDateKey(selectedDate)] || []).length ? (
                <div className="space-y-3">
                  {(appointmentsByDate[toDateKey(selectedDate)] || []).map(
                    (appointment) => (
                      <button
                        key={appointment.id}
                        type="button"
                        onClick={() => setSelectedAppointment(appointment)}
                        className="flex w-full flex-col gap-3 rounded-2xl border border-gray-200 p-4 text-left transition hover:border-[#E30613]/40 hover:shadow-sm sm:flex-row sm:items-center sm:gap-5"
                      >
                        <div className="min-w-24">
                          <p className="text-sm font-bold text-gray-900">
                            {formatTime(appointment.appointment_time)}
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            {appointment.duration_minutes} min
                          </p>
                        </div>

                        <div className="hidden h-10 w-px bg-gray-100 sm:block" />

                        <div className="flex-1">
                          <p className="font-semibold text-gray-900">
                            {appointment.patient_name}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {appointment.reason || "Physiotherapy consultation"}
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            Therapist:{" "}
                            {appointment.therapist_name || "Not assigned"}
                          </p>
                        </div>

                        <span
                          className={`inline-flex w-fit rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${statusClasses(
                            appointment.status,
                          )}`}
                        >
                          {appointment.status.replaceAll("_", " ")}
                        </span>
                      </button>
                    ),
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-gray-200 px-5 py-16 text-center">
                  <CalendarDays size={30} className="mx-auto text-gray-300" />
                  <p className="mt-3 font-semibold text-gray-700">
                    No appointments scheduled
                  </p>
                  <p className="mt-1 text-sm text-gray-400">
                    There are no bookings for this date.
                  </p>
                </div>
              )}
            </div>
          )}

          {!loading && appointments.length === 0 && !error && (
            <div className="border-t border-gray-100 px-5 py-3 text-center text-xs text-gray-400">
              No appointments found for the selected date range and filters.
            </div>
          )}
        </section>
      </main>

      {/* Appointment details modal */}
      {selectedAppointment &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            onClick={() => setSelectedAppointment(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="calendar-appointment-title"
              className="w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between border-b border-gray-100 p-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#E30613]">
                    Appointment details
                  </p>
                  <h3
                    id="calendar-appointment-title"
                    className="mt-2 text-2xl font-bold"
                  >
                    {selectedAppointment.patient_name}
                  </h3>
                  <p className="mt-1 text-xs text-gray-400">
                    Booking reference: {selectedAppointment.id}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedAppointment(null)}
                  aria-label="Close appointment details"
                  className="rounded-xl border border-gray-200 p-2 text-gray-500 hover:bg-gray-50"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-5 p-6">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="text-xs text-gray-400">Date</p>
                    <p className="mt-2 text-sm font-semibold">
                      {parseDate(
                        selectedAppointment.appointment_date,
                      ).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <div className="rounded-xl bg-gray-50 p-4">
                    <p className="text-xs text-gray-400">Time</p>
                    <p className="mt-2 text-sm font-semibold">
                      {formatTime(selectedAppointment.appointment_time)}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <UserRound size={17} className="text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-400">Patient</p>
                      <p className="text-sm font-semibold">
                        {selectedAppointment.patient_name}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Users size={17} className="text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-400">Therapist</p>
                      <p className="text-sm font-semibold">
                        {selectedAppointment.therapist_name || "Not assigned"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <Clock3 size={17} className="text-gray-400" />
                    <div>
                      <p className="text-xs text-gray-400">Duration</p>
                      <p className="text-sm font-semibold">
                        {selectedAppointment.duration_minutes} minutes
                      </p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-gray-100 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Treatment / Reason
                  </p>
                  <p className="mt-2 text-sm leading-6 text-gray-700">
                    {selectedAppointment.reason || "No reason provided."}
                  </p>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Booking status
                  </p>
                  <span
                    className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${statusClasses(
                      selectedAppointment.status,
                    )}`}
                  >
                    {selectedAppointment.status.replaceAll("_", " ")}
                  </span>
                </div>

                <div>
                  <p className="text-xs text-gray-400">Patient phone</p>
                  <p className="mt-1 text-sm font-semibold">
                    {selectedAppointment.patient_phone}
                  </p>
                </div>
              </div>

              <div className="flex justify-end border-t border-gray-100 bg-gray-50/70 p-5">
                <button
                  type="button"
                  onClick={() => setSelectedAppointment(null)}
                  className="rounded-xl bg-[#171717] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-black"
                >
                  Close details
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

