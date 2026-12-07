
import { useEffect, useState } from "react";

import {
  CalendarDays,
  Clock,
  CheckCircle2,
  Activity,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import type {
  StaffUser,
  StaffSession,
  DashboardStats,
  AppointmentSummary,
} from "../../services/api";

import {
  getDashboardStats,
  getRecentAppointments,
} from "../../services/api";

function readSessionData<T>(key: string): T | null {
  try {
    const value = sessionStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}


function formatAppointmentDate(date: string) {
  if (!date) return "Date unavailable";

  // Date-only values should be interpreted in local time.
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(`${date}T00:00:00`)
    : new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}


function formatAppointmentTime(time: string) {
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

function getStatusStyle(status: string) {
  switch (status.toLowerCase()) {
    case "confirmed":
      return "bg-green-50 text-green-700";

    case "pending":
      return "bg-amber-50 text-amber-700";

    case "rejected":
    case "cancelled":
      return "bg-red-50 text-red-700";

    case "completed":
      return "bg-blue-50 text-blue-700";

    default:
      return "bg-gray-100 text-gray-600";
  }
}

export default function AdminDashboardPage() {
  const [refreshKey, setRefreshKey] = useState(0);
  
  const [error, setError] = useState("");

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [appointments, setAppointments] = useState<AppointmentSummary[]>([]);

  const user = readSessionData<StaffUser>("staff_user");
  const session = readSessionData<StaffSession>("staff_session");

  const accessToken = session?.access_token;
  const [loading, setLoading] = useState(Boolean(accessToken));

 useEffect(() => {
  if (!accessToken) {
    return;
  }

  const token = accessToken;

  let isMounted = true;

  async function loadDashboard() {
    try {
      setError("");

      const [statsResponse, appointmentsResponse] = await Promise.all([
        getDashboardStats(token),
        getRecentAppointments(token, 5),
      ]);

      if (!isMounted) return;

      setStats(statsResponse.data);
      setAppointments(appointmentsResponse.data);
    } catch (err) {
      if (!isMounted) return;

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard data."
      );
    } finally {
      if (isMounted) {
        setLoading(false);
      }
    }
  }

  void loadDashboard();

  return () => {
    isMounted = false;
  };
}, [accessToken, refreshKey]);

  const handleRefresh = () => {
    setLoading(true);
    setRefreshKey((previous) => previous + 1);
  };

  const statistics = [
    {
      title: "Total appointments",
      value: stats?.total_appointments,
      icon: CalendarDays,
      description: "All recorded appointments",
      iconBg: "bg-red-50",
      iconColor: "text-[#E30613]",
    },
    {
      title: "Pending requests",
      value: stats?.pending_appointments,
      icon: Clock,
      description: "Awaiting clinic confirmation",
      iconBg: "bg-amber-50",
      iconColor: "text-amber-600",
    },
    {
      title: "Confirmed",
      value: stats?.confirmed_appointments,
      icon: CheckCircle2,
      description: "Confirmed appointments",
      iconBg: "bg-green-50",
      iconColor: "text-green-600",
    },
    {
      title: "Active therapists",
      value: stats?.active_therapists,
      icon: Activity,
      description: "Currently active therapists",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
    },
  ];

  return (
    <div className="mx-auto max-w-[1500px] space-y-8">

      {/* Welcome section */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-[#E30613]">
            CLINIC OVERVIEW
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#171717] sm:text-3xl">
            Good to see you, {user?.full_name?.split(" ")[0] || "Admin"}.
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Here's what's happening at your clinic.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={loading}
          className="inline-flex w-fit items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh data
        </button>
      </section>

      {/* Missing session */}
      {!accessToken && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Your session is missing. Please sign in again.
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Unable to load dashboard</p>
            <p className="mt-1">{error}</p>
          </div>
        </div>
      )}

      {/* Statistics */}
      <section>
        <div className="mb-4">
          <h2 className="text-base font-bold text-gray-800">
            Performance overview
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            A snapshot of your clinic's activity.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statistics.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.title}
                className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-500">
                    {stat.title}
                  </p>

                  <div className={`rounded-xl p-3 ${stat.iconBg} ${stat.iconColor}`}>
                    <Icon size={19} />
                  </div>
                </div>

                <p className="mt-5 text-3xl font-bold tabular-nums text-[#171717]">
                  {loading ? (
                    <span className="inline-block h-9 w-12 animate-pulse rounded-md bg-gray-100" />
                  ) : (
                    stat.value ?? "—"
                  )}
                </p>

                <p className="mt-2 text-xs text-gray-400">
                  {stat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent appointments */}
      <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 px-6 py-5">
          <div>
            <h2 className="text-base font-bold text-gray-800">
              Recent appointments
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Your latest patient booking requests.
            </p>
          </div>

          <span className="rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700">
            Live data
          </span>
        </div>

        {loading ? (
          <div className="space-y-4 p-6">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-16 animate-pulse rounded-xl bg-gray-100"
              />
            ))}
          </div>
        ) : appointments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/70 text-xs uppercase tracking-wider text-gray-400">
                  <th className="px-6 py-4 font-semibold">Patient</th>
                  <th className="px-6 py-4 font-semibold">Appointment</th>
                  <th className="px-6 py-4 font-semibold">Treatment / Reason</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody>
                {appointments.map((appointment) => (
                  <tr
                    key={appointment.id}
                    className="border-b border-gray-50 last:border-0 hover:bg-gray-50/60"
                  >
                    <td className="px-6 py-5">
                      <p className="font-semibold text-gray-800">
                        {appointment.patient_name}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {appointment.patient_phone}
                      </p>
                    </td>

                    <td className="px-6 py-5">
                      <p className="text-sm font-medium text-gray-700">
                        {formatAppointmentDate(appointment.appointment_date)}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {formatAppointmentTime(appointment.appointment_time)}
                      </p>
                    </td>

                    <td className="max-w-48 px-6 py-5">
                      <p className="truncate text-sm text-gray-600">
                        {appointment.reason || "Not specified"}
                      </p>
                    </td>

                    <td className="px-6 py-5">
                      <span
                        className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(
                          appointment.status
                        )}`}
                      >
                        {appointment.status.replaceAll("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : error ? (
          <div className="flex min-h-52 flex-col items-center justify-center text-center">
            <AlertCircle size={28} className="text-red-400" />
            <p className="mt-3 font-semibold text-gray-700">
              Appointments couldn't be loaded
            </p>
            <p className="mt-1 text-sm text-gray-400">
              Refresh the dashboard to try again.
            </p>
          </div>
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center text-center">
            <div className="rounded-2xl bg-red-50 p-4 text-[#E30613]">
              <CalendarDays size={28} />
            </div>

            <h3 className="mt-5 font-semibold text-gray-800">
              No appointments yet
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-gray-400">
              New patient booking requests will appear here.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
