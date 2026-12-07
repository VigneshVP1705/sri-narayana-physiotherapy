/* eslint-disable react-hooks/set-state-in-effect */

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock3,
  Plus,
  Pencil,
  Trash2,
  Power,
  LoaderCircle,
  RefreshCw,
  X,
  Users,
  AlertCircle,
} from "lucide-react";

import {
  getTherapists,
  getTherapistAvailability,
  createAvailability,
  updateAvailability,
  deleteAvailability,
  type Therapist,
  type TherapistAvailability,
} from "../../services/api";

const DAYS = [
  { value: 1, label: "Monday", short: "MON" },
  { value: 2, label: "Tuesday", short: "TUE" },
  { value: 3, label: "Wednesday", short: "WED" },
  { value: 4, label: "Thursday", short: "THU" },
  { value: 5, label: "Friday", short: "FRI" },
  { value: 6, label: "Saturday", short: "SAT" },
  { value: 0, label: "Sunday", short: "SUN" },
];

interface PeriodForm {
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
}

const initialForm: PeriodForm = {
  day_of_week: 1,
  start_time: "09:00",
  end_time: "17:00",
  is_available: true,
};

function getAccessToken(): string {
  const storedSession = sessionStorage.getItem("staff_session");

  if (!storedSession) {
    throw new Error("Your session has expired. Please log in again.");
  }

  const session = JSON.parse(storedSession);

  if (!session.access_token) {
    throw new Error("Access token not found. Please log in again.");
  }

  return session.access_token;
}

export default function AdminAvailabilityPage() {
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [selectedTherapistId, setSelectedTherapistId] = useState("");

  const [availability, setAvailability] = useState<TherapistAvailability[]>([]);

  const [loadingTherapists, setLoadingTherapists] = useState(true);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [pageError, setPageError] = useState("");
  const [actionError, setActionError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPeriod, setEditingPeriod] =
    useState<TherapistAvailability | null>(null);

  const [form, setForm] = useState<PeriodForm>(initialForm);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const activeTherapists = useMemo(
    () => therapists.filter((therapist) => therapist.is_active),
    [therapists]
  );

  const selectedTherapist = activeTherapists.find(
    (therapist) => therapist.id === selectedTherapistId
  );

  const loadTherapists = useCallback(async () => {
    try {
      setLoadingTherapists(true);
      setPageError("");

      const data = await getTherapists(getAccessToken());

      setTherapists(data);

      const active = data.filter((therapist) => therapist.is_active);

      setSelectedTherapistId((current) => {
        if (active.some((therapist) => therapist.id === current)) {
          return current;
        }

        return active[0]?.id ?? "";
      });
    } catch (error) {
      console.error("Unable to load therapists:", error);
      setPageError(
        error instanceof Error
          ? error.message
          : "Unable to load therapists."
      );
    } finally {
      setLoadingTherapists(false);
    }
  }, []);

  const loadAvailability = useCallback(async () => {
    if (!selectedTherapistId) {
      setAvailability([]);
      return;
    }

    try {
      setLoadingAvailability(true);
      setActionError("");

      const response = await getTherapistAvailability(
        getAccessToken(),
        selectedTherapistId
      );

      setAvailability(response.data);
    } catch (error) {
      console.error("Unable to load availability:", error);
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to load therapist availability."
      );
    } finally {
      setLoadingAvailability(false);
    }
  }, [selectedTherapistId]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        setLoadingTherapists(true);

        const data = await getTherapists(getAccessToken());

        if (cancelled) return;

        setTherapists(data);

        const active = data.filter((therapist) => therapist.is_active);

        setSelectedTherapistId((current) => {
          if (active.some((therapist) => therapist.id === current)) {
            return current;
          }

          return active[0]?.id ?? "";
        });
      } catch (error) {
        if (!cancelled) {
          setPageError(
            error instanceof Error
              ? error.message
              : "Unable to load therapists."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingTherapists(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!selectedTherapistId) {
      setAvailability([]);
      return;
    }

    const load = async () => {
      try {
        setLoadingAvailability(true);
        setActionError("");

        const response = await getTherapistAvailability(
          getAccessToken(),
          selectedTherapistId
        );

        if (!cancelled) {
          setAvailability(response.data);
        }
      } catch (error) {
        if (!cancelled) {
          setActionError(
            error instanceof Error
              ? error.message
              : "Unable to load availability."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingAvailability(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [selectedTherapistId]);

  const activePeriods = availability.filter(
    (period) => period.is_available
  ).length;

  const openCreateModal = (dayOfWeek: number) => {
    setEditingPeriod(null);
    setForm({
      ...initialForm,
      day_of_week: dayOfWeek,
    });
    setActionError("");
    setModalOpen(true);
  };

  const openEditModal = (period: TherapistAvailability) => {
    setEditingPeriod(period);
    setForm({
      day_of_week: period.day_of_week,
      start_time: period.start_time.slice(0, 5),
      end_time: period.end_time.slice(0, 5),
      is_available: period.is_available,
    });
    setActionError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingPeriod(null);
    setForm(initialForm);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedTherapistId) return;

    if (form.start_time >= form.end_time) {
      setActionError("End time must be later than start time.");
      return;
    }

    try {
      setSaving(true);
      setActionError("");

      const token = getAccessToken();

      if (editingPeriod) {
        const response = await updateAvailability(
          token,
          editingPeriod.id,
          form
        );

        setAvailability((previous) =>
          previous
            .map((period) =>
              period.id === response.data.id ? response.data : period
            )
            .sort(
              (a, b) =>
                a.day_of_week - b.day_of_week ||
                a.start_time.localeCompare(b.start_time)
            )
        );
      } else {
        const response = await createAvailability(token, {
          therapist_id: selectedTherapistId,
          ...form,
        });

        setAvailability((previous) =>
          [...previous, response.data].sort(
            (a, b) =>
              a.day_of_week - b.day_of_week ||
              a.start_time.localeCompare(b.start_time)
          )
        );
      }

      setModalOpen(false);
      setEditingPeriod(null);
      setForm(initialForm);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to save availability."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (
    period: TherapistAvailability
  ) => {
    try {
      setUpdatingId(period.id);
      setActionError("");

      const response = await updateAvailability(
        getAccessToken(),
        period.id,
        { is_available: !period.is_available }
      );

      setAvailability((previous) =>
        previous.map((item) =>
          item.id === period.id ? response.data : item
        )
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to update availability."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (period: TherapistAvailability) => {
    const confirmed = window.confirm(
      `Delete this ${DAYS.find((day) => day.value === period.day_of_week)?.label} working period (${period.start_time.slice(0, 5)}–${period.end_time.slice(0, 5)})?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(period.id);
      setActionError("");

      await deleteAvailability(getAccessToken(), period.id);

      setAvailability((previous) =>
        previous.filter((item) => item.id !== period.id)
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Unable to delete availability."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const getDayPeriods = (dayOfWeek: number) =>
    availability
      .filter((period) => period.day_of_week === dayOfWeek)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));

  return (
    <div className="min-h-screen bg-[#F8F7F5] px-4 py-6 sm:px-7 lg:px-9">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E30613]">
              Clinic management
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#171717] sm:text-4xl">
              Therapist Availability
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
              Manage weekly working hours and appointment availability for
              your clinic's therapists.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadTherapists()}
            disabled={loadingTherapists}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loadingTherapists ? "animate-spin" : ""}
            />
            Refresh therapists
          </button>
        </div>

        {pageError && (
          <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{pageError}</p>
          </div>
        )}

        <div className="mt-8 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-[#E30613]">
                <Users size={21} />
              </div>

              <div>
                <h2 className="font-bold text-[#171717]">
                  Select therapist
                </h2>
                <p className="mt-0.5 text-xs text-gray-500">
                  Choose whose weekly schedule you want to manage.
                </p>
              </div>
            </div>

            <div className="w-full sm:max-w-sm">
              <select
                value={selectedTherapistId}
                onChange={(event) =>
                  setSelectedTherapistId(event.target.value)
                }
                disabled={loadingTherapists || activeTherapists.length === 0}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-800 outline-none transition focus:border-[#E30613] focus:ring-2 focus:ring-red-100 disabled:bg-gray-50"
              >
                <option value="">
                  {loadingTherapists
                    ? "Loading therapists..."
                    : "Select a therapist"}
                </option>

                {activeTherapists.map((therapist) => (
                  <option key={therapist.id} value={therapist.id}>
                    {therapist.full_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!loadingTherapists && activeTherapists.length === 0 && (
            <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
              No active therapists found. Add or activate a therapist before
              configuring availability.
            </p>
          )}
        </div>

        {selectedTherapist && (
          <>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatCard
                label="Selected therapist"
                value={selectedTherapist.full_name}
                icon={<Users size={19} />}
              />

              <StatCard
                label="Working periods"
                value={availability.length}
                icon={<CalendarDays size={19} />}
              />

              <StatCard
                label="Active periods"
                value={activePeriods}
                icon={<Clock3 size={19} />}
              />
            </div>

            <div className="mb-5 mt-9 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-[#171717]">
                  Weekly schedule
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Add one or more working periods for each day.
                </p>
              </div>

              <button
                type="button"
                onClick={() => void loadAvailability()}
                disabled={loadingAvailability}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={15}
                  className={loadingAvailability ? "animate-spin" : ""}
                />
                Refresh schedule
              </button>
            </div>

            {actionError && (
              <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
                <p>{actionError}</p>
                <button
                  type="button"
                  onClick={() => setActionError("")}
                  className="ml-auto text-red-500 hover:text-red-700"
                  aria-label="Dismiss error"
                >
                  <X size={17} />
                </button>
              </div>
            )}

            {loadingAvailability ? (
              <div className="flex min-h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white">
                <div className="text-center">
                  <LoaderCircle
                    size={30}
                    className="mx-auto animate-spin text-[#E30613]"
                  />
                  <p className="mt-3 text-sm text-gray-500">
                    Loading weekly schedule...
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {DAYS.map((day) => {
                  const periods = getDayPeriods(day.value);
                  const hasActivePeriod = periods.some(
                    (period) => period.is_available
                  );

                  return (
                    <section
                      key={day.value}
                      className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_3px_15px_rgba(0,0,0,0.025)]"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF0F0] text-xs font-extrabold tracking-wide text-[#E30613]">
                            {day.short}
                          </div>

                          <div>
                            <h3 className="font-bold text-[#171717]">
                              {day.label}
                            </h3>
                            <p className="mt-0.5 text-xs text-gray-400">
                              {periods.length} working{" "}
                              {periods.length === 1 ? "period" : "periods"}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            hasActivePeriod
                              ? "bg-green-50 text-green-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {hasActivePeriod ? "Working" : "Day off"}
                        </span>
                      </div>

                      <div className="mt-5 space-y-3">
                        {periods.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-gray-200 px-3 py-5 text-center">
                            <p className="text-sm font-medium text-gray-500">
                              No hours configured
                            </p>
                            <p className="mt-1 text-xs text-gray-400">
                              This day is unavailable for bookings.
                            </p>
                          </div>
                        ) : (
                          periods.map((period) => (
                            <div
                              key={period.id}
                              className={`rounded-xl border p-3 ${
                                period.is_available
                                  ? "border-green-100 bg-green-50/60"
                                  : "border-gray-200 bg-gray-50"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <Clock3
                                    size={15}
                                    className={
                                      period.is_available
                                        ? "text-green-700"
                                        : "text-gray-400"
                                    }
                                  />

                                  <span className="text-sm font-bold tabular-nums text-gray-800">
                                    {period.start_time.slice(0, 5)} –{" "}
                                    {period.end_time.slice(0, 5)}
                                  </span>
                                </div>

                                <span
                                  className={`text-[10px] font-bold ${
                                    period.is_available
                                      ? "text-green-700"
                                      : "text-gray-400"
                                  }`}
                                >
                                  {period.is_available ? "ACTIVE" : "OFF"}
                                </span>
                              </div>

                              <div className="mt-3 flex items-center justify-between border-t border-gray-200/70 pt-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleToggleAvailability(period)
                                  }
                                  disabled={
                                    updatingId === period.id ||
                                    deletingId === period.id
                                  }
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 transition hover:text-[#E30613] disabled:opacity-50"
                                >
                                  {updatingId === period.id ? (
                                    <LoaderCircle
                                      size={14}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <Power size={14} />
                                  )}
                                  {period.is_available ? "Disable" : "Enable"}
                                </button>

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(period)}
                                    disabled={deletingId === period.id}
                                    aria-label="Edit working period"
                                    className="rounded-lg p-2 text-gray-500 transition hover:bg-white hover:text-[#E30613]"
                                  >
                                    <Pencil size={14} />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => void handleDelete(period)}
                                    disabled={deletingId === period.id}
                                    aria-label="Delete working period"
                                    className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                  >
                                    {deletingId === period.id ? (
                                      <LoaderCircle
                                        size={14}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <Trash2 size={14} />
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openCreateModal(day.value)}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 px-3 py-3 text-xs font-bold text-gray-600 transition hover:border-[#E30613] hover:bg-red-50 hover:text-[#E30613]"
                      >
                        <Plus size={15} />
                        Add working hours
                      </button>
                    </section>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-[3px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E30613]">
                  Weekly schedule
                </p>

                <h2 className="mt-1 text-xl font-bold text-[#171717]">
                  {editingPeriod ? "Edit working hours" : "Add working hours"}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  {selectedTherapist?.full_name}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close dialog"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Day of week
                </label>

                <select
                  value={form.day_of_week}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      day_of_week: Number(event.target.value),
                    }))
                  }
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#E30613] focus:ring-2 focus:ring-red-100"
                >
                  {DAYS.map((day) => (
                    <option key={day.value} value={day.value}>
                      {day.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Start time
                  </label>
                  <input
                    type="time"
                    required
                    value={form.start_time}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        start_time: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#E30613] focus:ring-2 focus:ring-red-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    End time
                  </label>
                  <input
                    type="time"
                    required
                    value={form.end_time}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        end_time: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-gray-200 px-3 py-3 text-sm outline-none focus:border-[#E30613] focus:ring-2 focus:ring-red-100"
                  />
                </div>
              </div>

              <label className="flex items-center justify-between rounded-xl border border-gray-200 p-4">
                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    Available for appointments
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Enable or disable this working period.
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={form.is_available}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      is_available: event.target.checked,
                    }))
                  }
                  className="h-5 w-5 accent-[#E30613]"
                />
              </label>

              {actionError && (
                <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {actionError}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#E30613] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#BF0010] disabled:opacity-60"
                >
                  {saving && (
                    <LoaderCircle size={16} className="animate-spin" />
                  )}
                  {saving
                    ? "Saving..."
                    : editingPeriod
                      ? "Save changes"
                      : "Add period"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{label}</p>
        <div className="rounded-xl bg-red-50 p-2.5 text-[#E30613]">
          {icon}
        </div>
      </div>

      <p className="mt-4 truncate text-2xl font-bold tracking-tight text-[#171717]">
        {value}
      </p>
    </div>
  );
}
