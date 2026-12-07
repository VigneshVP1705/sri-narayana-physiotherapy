import { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  CalendarDays,
  Clock,
  ChevronLeft,
  ChevronRight,
  Users,
  Filter,
  AlertCircle,
  MessageCircle,
} from "lucide-react";
import Modal from "../../components/common/Modal";
import type {
  StaffSession,
  AppointmentSummary,
  AppointmentsResponse,
  AppointmentStatus,
} from "../../services/api";

import { getAppointments, updateAppointmentStatus } from "../../services/api";
function getSession(): StaffSession | null {
  try {
    const stored = sessionStorage.getItem("staff_session");
    return stored ? (JSON.parse(stored) as StaffSession) : null;
  } catch {
    return null;
  }
}

function formatDate(date: string) {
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

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);

  if (Number.isNaN(hours) || Number.isNaN(minutes)) return time;

  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function buildWhatsappMessage(appointment: AppointmentSummary) {
  const treatment = (appointment.reason || "Physiotherapy consultation")
    .replace(/^treatment:\s*/i, "")
    .trim();

  return `Hello ${appointment.patient_name},

Your appointment at Sri Narayana Physiotherapy Clinic has been confirmed.

Appointment Details:
Date: ${formatDate(appointment.appointment_date)}
Time: ${formatTime(appointment.appointment_time)}
Treatment: ${treatment}

Location: Sothupakkam, Tamil Nadu

Please arrive 5–10 minutes before your scheduled appointment.

For any changes or queries, please contact us at 8072 554 569.

Thank you for choosing Sri Narayana Physiotherapy Clinic.`;
}

function statusStyle(status: string) {
  switch (status.toLowerCase()) {
    case "confirmed":
      return "bg-green-50 text-green-700";

    case "pending":
      return "bg-amber-50 text-amber-700";

    case "completed":
      return "bg-blue-50 text-blue-700";

    case "rejected":
    case "cancelled":
      return "bg-red-50 text-red-700";

    default:
      return "bg-gray-100 text-gray-600";
  }
}

export default function AdminAppointmentsPage() {
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState<AppointmentSummary[]>([]);
  const [pagination, setPagination] = useState<
    AppointmentsResponse["pagination"] | null
  >(null);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedAppointment, setSelectedAppointment] =
    useState<AppointmentSummary | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [statusError, setStatusError] = useState("");

  const [pendingStatus, setPendingStatus] = useState<AppointmentStatus | null>(
    null,
  );

  const session = getSession();
  const accessToken = session?.access_token;

  const whatsappNumber = selectedAppointment
    ? selectedAppointment.patient_phone.replace(/\D/g, "")
    : "";

  const formattedWhatsappNumber =
    whatsappNumber.length === 10 ? `91${whatsappNumber}` : whatsappNumber;

  const handleCloseModal = useCallback(() => {
    setSelectedAppointment(null);
    setPendingStatus(null);
    setStatusError("");
  }, []);

  useEffect(() => {
    if (!accessToken) {
      navigate("/admin/login", { replace: true });
      return;
    }

    let isMounted = true;

    async function loadAppointments() {
      try {
        setLoading(true);
        setError("");

        const response = await getAppointments(accessToken!, page, 10);

        if (!isMounted) return;

        setAppointments(response.data);
        setPagination(response.pagination);
      } catch (err) {
        if (!isMounted) return;

        setError(
          err instanceof Error ? err.message : "Unable to load appointments.",
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadAppointments();

    return () => {
      isMounted = false;
    };
  }, [accessToken, page, navigate]);

  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        !searchValue ||
        appointment.patient_name.toLowerCase().includes(searchValue) ||
        appointment.patient_phone.includes(searchValue);

      const matchesStatus =
        statusFilter === "all" ||
        appointment.status.toLowerCase() === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [appointments, search, statusFilter]);

  const handleStatusUpdate = async () => {
    if (!selectedAppointment || !pendingStatus || !accessToken) {
      return;
    }

    try {
      setUpdatingStatus(true);
      setStatusError("");

      const response = await updateAppointmentStatus(
        selectedAppointment.id,
        pendingStatus,
        accessToken,
      );

      const updatedStatus = response.data.status;

      // Update the appointment in the table
      setAppointments((previous) =>
        previous.map((appointment) =>
          appointment.id === selectedAppointment.id
            ? { ...appointment, status: updatedStatus }
            : appointment,
        ),
      );

      // Update the currently opened modal
      setSelectedAppointment((previous) =>
        previous ? { ...previous, status: updatedStatus } : null,
      );

      setPendingStatus(null);
    } catch (err) {
      setStatusError(
        err instanceof Error
          ? err.message
          : "Unable to update appointment status.",
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePageChange = (nextPage: number) => {
    if (!pagination || nextPage < 1 || nextPage > pagination.totalPages) {
      return;
    }

    setPage(nextPage);
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#171717]">
      {/* Header */}

      <main className="mx-auto max-w-[1500px] px-5 py-9 sm:px-8 lg:px-10">
        {/* Page introduction */}
        <section className="mb-8">
          <p className="text-sm font-medium text-[#E30613]">
            PATIENT MANAGEMENT
          </p>

          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            Appointment workspace
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Manage patient bookings and monitor appointment requests.
          </p>
        </section>

        {/* Summary */}
        <div className="mb-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-red-50 p-3 text-[#E30613]">
                <CalendarDays size={20} />
              </div>
              <div>
                <p className="text-xs text-gray-500">Loaded appointments</p>
                <p className="mt-1 text-2xl font-bold">
                  {loading ? "—" : appointments.length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-50 p-3 text-amber-600">
                <Clock size={20} />
              </div>
              <div>
                <p className="text-xs text-gray-500">Pending on this page</p>
                <p className="mt-1 text-2xl font-bold">
                  {loading
                    ? "—"
                    : appointments.filter((item) => item.status === "pending")
                        .length}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                <Users size={20} />
              </div>
              <div>
                <p className="text-xs text-gray-500">Total records</p>
                <p className="mt-1 text-2xl font-bold">
                  {loading ? "—" : (pagination?.total ?? 0)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and filters */}
        <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <h3 className="font-bold">All appointments</h3>
              <p className="mt-1 text-xs text-gray-400">
                Browse and search patient bookings
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search patient or phone"
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#E30613] sm:w-64"
                />
              </div>

              <div className="relative">
                <Filter
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-8 text-sm outline-none focus:border-[#E30613] sm:w-44"
                >
                  <option value="all">All statuses</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="rejected">Rejected</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="m-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Unable to load appointments</p>
                <p className="mt-1">{error}</p>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-[#FAFAF9]">
                <tr className="text-xs uppercase tracking-wider text-gray-400">
                  <th className="px-6 py-4 font-semibold">Patient</th>
                  <th className="px-6 py-4 font-semibold">Date & time</th>
                  <th className="px-6 py-4 font-semibold">Reason</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  [1, 2, 3, 4, 5].map((item) => (
                    <tr key={item}>
                      <td colSpan={4} className="px-6 py-5">
                        <div className="h-8 animate-pulse rounded-lg bg-gray-100" />
                      </td>
                    </tr>
                  ))
                ) : filteredAppointments.length > 0 ? (
                  filteredAppointments.map((appointment) => (
                    <tr
                      key={appointment.id}
                      className="transition hover:bg-gray-50/70"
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
                          {formatDate(appointment.appointment_date)}
                        </p>
                        <p className="mt-1 text-xs text-gray-400">
                          {formatTime(appointment.appointment_time)}
                        </p>
                      </td>

                      <td className="max-w-64 px-6 py-5">
                        <p className="truncate text-sm text-gray-600">
                          {appointment.reason || "Not specified"}
                        </p>
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${statusStyle(
                            appointment.status,
                          )}`}
                        >
                          {appointment.status.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td className="px-6 py-5">
                        <button
                          onClick={() => setSelectedAppointment(appointment)}
                          className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:border-[#E30613] hover:text-[#E30613]"
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="px-6 py-20 text-center">
                      <CalendarDays
                        size={30}
                        className="mx-auto text-gray-300"
                      />
                      <p className="mt-4 font-semibold text-gray-700">
                        No appointments found
                      </p>
                      <p className="mt-1 text-sm text-gray-400">
                        Try changing your search or status filter.
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-xs text-gray-500">
              {pagination
                ? `Page ${pagination.page} of ${Math.max(pagination.totalPages, 1)} · ${pagination.total} total records`
                : "Loading pagination..."}
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={loading || page <= 1}
                className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={15} />
                Previous
              </button>

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={
                  loading || !pagination || page >= pagination.totalPages
                }
                className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </section>

        {selectedAppointment && (
          <Modal onClose={handleCloseModal}>
            {/* Header - fixed */}
            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 p-6 sm:p-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#E30613]">
                  Appointment information
                </p>

                <h3 className="mt-2 text-2xl font-bold">Booking details</h3>

                <p className="mt-1 text-xs text-gray-400">
                  Reference: {selectedAppointment.id}
                </p>
              </div>

              <button
                onClick={handleCloseModal}
                aria-label="Close appointment details"
                className="rounded-xl border border-gray-200 p-2 text-gray-500 hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            {/* Scrollable content */}
            <div className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain p-6 sm:p-8">
              {/* Patient */}
              <div>
                <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-400">
                  Patient information
                </p>

                <div className="rounded-2xl bg-[#F8F7F5] p-5">
                  <h4 className="text-lg font-bold">
                    {selectedAppointment.patient_name}
                  </h4>

                  <p className="mt-2 text-sm text-gray-500">
                    {selectedAppointment.patient_phone}
                  </p>
                </div>
              </div>

              {/* Appointment */}
              <div>
                <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-gray-400">
                  Appointment information
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-gray-100 p-4">
                    <p className="text-xs text-gray-400">Appointment date</p>
                    <p className="mt-2 font-semibold">
                      {formatDate(selectedAppointment.appointment_date)}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-gray-100 p-4">
                    <p className="text-xs text-gray-400">Appointment time</p>
                    <p className="mt-2 font-semibold">
                      {formatTime(selectedAppointment.appointment_time)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Reason */}
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-400">
                  Treatment / Reason
                </p>

                <div className="rounded-2xl border border-gray-100 p-5">
                  <p className="text-sm leading-7 text-gray-700">
                    {selectedAppointment.reason || "No reason provided."}
                  </p>
                </div>
              </div>

              {/* Status */}
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-gray-400">
                  Booking status
                </p>

                <span
                  className={`inline-flex rounded-full px-4 py-2 text-sm font-semibold capitalize ${statusStyle(
                    selectedAppointment.status,
                  )}`}
                >
                  {selectedAppointment.status.replaceAll("_", " ")}
                </span>
              </div>

              {/* Pending appointment actions */}
              {selectedAppointment.status === "pending" && (
                <div className="rounded-2xl border border-gray-200 bg-[#FAFAF9] p-5">
                  <h4 className="font-bold text-gray-900">
                    Review appointment request
                  </h4>

                  <p className="mt-1 text-sm text-gray-500">
                    Confirm this appointment or reject the request.
                  </p>

                  {statusError && (
                    <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {statusError}
                    </div>
                  )}

                  {pendingStatus ? (
                    <div className="mt-5">
                      <p className="text-sm font-medium text-gray-700">
                        {pendingStatus === "confirmed"
                          ? "Are you sure you want to confirm this appointment?"
                          : "Are you sure you want to reject this appointment?"}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          onClick={handleStatusUpdate}
                          disabled={updatingStatus}
                          className="rounded-xl bg-[#E30613] px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                        >
                          {updatingStatus ? "Updating..." : "Yes, continue"}
                        </button>

                        <button
                          onClick={() => {
                            setPendingStatus(null);
                            setStatusError("");
                          }}
                          disabled={updatingStatus}
                          className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-white disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        onClick={() => {
                          setStatusError("");
                          setPendingStatus("confirmed");
                        }}
                        className="rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700"
                      >
                        Confirm appointment
                      </button>

                      <button
                        onClick={() => {
                          setStatusError("");
                          setPendingStatus("rejected");
                        }}
                        className="rounded-xl border border-red-200 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                      >
                        Reject appointment
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* WhatsApp notification */}
              {selectedAppointment.status === "confirmed" && (
                <div className="rounded-2xl border border-green-100 bg-green-50/70 p-5">
                  <h4 className="font-bold text-gray-900">
                    Notify the patient
                  </h4>

                  <p className="mt-1 text-sm text-gray-600">
                    Send the confirmed appointment details through WhatsApp.
                  </p>

                  {formattedWhatsappNumber.length >= 10 ? (
                    <a
                      href={`https://wa.me/${formattedWhatsappNumber}?text=${encodeURIComponent(
                        buildWhatsappMessage(selectedAppointment),
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1DA851]"
                    >
                      <MessageCircle size={18} />
                      Send WhatsApp confirmation
                    </a>
                  ) : (
                    <p className="mt-4 text-sm text-red-600">
                      Patient phone number is invalid.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Footer - fixed */}
            <div className="flex shrink-0 justify-end border-t border-gray-100 bg-gray-50/70 p-5 sm:px-8">
              <button
                onClick={handleCloseModal}
                className="rounded-xl bg-[#171717] px-6 py-3 text-sm font-semibold text-white hover:bg-black"
              >
                Close details
              </button>
            </div>
          </Modal>
        )}

        {/* WhatsApp confirmation */}
        {selectedAppointment && selectedAppointment.status === "confirmed" && (
          <div className="rounded-2xl border border-green-100 bg-green-50/70 p-5">
            <h4 className="font-bold text-gray-900">Notify the patient</h4>

            <p className="mt-1 text-sm text-gray-600">
              The appointment is confirmed. Send the patient their booking
              details through WhatsApp.
            </p>

            {formattedWhatsappNumber.length >= 10 ? (
              <a
                href={`https://wa.me/${formattedWhatsappNumber}?text=${encodeURIComponent(
                  buildWhatsappMessage(selectedAppointment),
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#1DA851]"
              >
                <MessageCircle size={18} />
                Send WhatsApp confirmation
              </a>
            ) : (
              <p className="mt-4 text-sm text-red-600">
                Patient phone number is invalid. Please verify the number.
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
