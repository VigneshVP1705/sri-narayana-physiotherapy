import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  Search,
  Plus,
  Users,
  UserRound,
  Phone,
  Mail,
  Stethoscope,
  Pencil,
  Power,
  X,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  getTherapists,
  createTherapist,
  updateTherapist,
  type Therapist,
  type CreateTherapistInput,
} from "../../services/api";

const initialForm: CreateTherapistInput = {
  full_name: "",
  phone: "",
  email: "",
  specialization: "",
};

function getAccessToken(): string {
  const session = sessionStorage.getItem("staff_session");

  if (!session) {
    throw new Error("Your session has expired. Please log in again.");
  }

  const parsedSession = JSON.parse(session);

  if (!parsedSession.access_token) {
    throw new Error("Access token not found. Please log in again.");
  }

  return parsedSession.access_token;
}

export default function AdminTherapistsPage() {
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTherapist, setEditingTherapist] =
    useState<Therapist | null>(null);

  const [form, setForm] =
    useState<CreateTherapistInput>(initialForm);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

 const loadTherapists = useCallback(async () => {
  try {
    setLoading(true);
    setError("");

    const token = getAccessToken();
    const data = await getTherapists(token);

    setTherapists(data);
  } catch (err) {
    console.error("Failed to load therapists:", err);
    setError("Unable to load therapists. Please try again.");
  } finally {
    setLoading(false);
  }
}, []);

useEffect(() => {
  let cancelled = false;

  const fetchInitialTherapists = async () => {
    try {
      const token = getAccessToken();
      const data = await getTherapists(token);

      if (!cancelled) {
        setTherapists(data);
      }
    } catch (err) {
      console.error("Failed to load therapists:", err);

      if (!cancelled) {
        setError("Unable to load therapists. Please try again.");
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  };

  void fetchInitialTherapists();

  return () => {
    cancelled = true;
  };
}, []);

  const filteredTherapists = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return therapists;

    return therapists.filter((therapist) =>
      [
        therapist.full_name,
        therapist.specialization,
        therapist.email,
        therapist.phone,
      ]
        .filter(Boolean)
        .some((value) =>
          value!.toLowerCase().includes(query)
        )
    );
  }, [therapists, search]);

  const activeCount = therapists.filter(
    (therapist) => therapist.is_active
  ).length;

  const inactiveCount = therapists.length - activeCount;

  function openCreateModal() {
    setEditingTherapist(null);
    setForm(initialForm);
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(therapist: Therapist) {
    setEditingTherapist(therapist);

    setForm({
      full_name: therapist.full_name,
      phone: therapist.phone || "",
      email: therapist.email || "",
      specialization: therapist.specialization || "",
    });

    setFormError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingTherapist(null);
    setForm(initialForm);
    setFormError("");
  }

  function handleInputChange(
    field: keyof CreateTherapistInput,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    try {
      setSaving(true);
      setFormError("");

      const token = getAccessToken();

      const payload: CreateTherapistInput = {
        full_name: form.full_name.trim(),
        phone: form.phone?.trim() || "",
        email: form.email?.trim() || "",
        specialization: form.specialization?.trim() || "",
      };

      if (editingTherapist) {
        const updated = await updateTherapist(
          token,
          editingTherapist.id,
          payload
        );

        setTherapists((previous) =>
          previous.map((therapist) =>
            therapist.id === updated.id ? updated : therapist
          )
        );
      } else {
        const created = await createTherapist(token, payload);

        setTherapists((previous) => [created, ...previous]);
      }

      setModalOpen(false);
      setEditingTherapist(null);
      setForm(initialForm);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Unable to save therapist"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(therapist: Therapist) {
    const action = therapist.is_active
      ? "deactivate"
      : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${therapist.full_name}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(therapist.id);

      const updated = await updateTherapist(
        getAccessToken(),
        therapist.id,
        { is_active: !therapist.is_active }
      );

      setTherapists((previous) =>
        previous.map((item) =>
          item.id === updated.id ? updated : item
        )
      );
    } catch (err) {
      window.alert(
        err instanceof Error
          ? err.message
          : "Unable to update therapist status"
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8F7F5] px-4 py-6 sm:px-7 lg:px-9">
      <div className="mx-auto max-w-7xl">

        {/* Page heading */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E30613]">
              Clinic management
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#171717] sm:text-4xl">
              Our Therapists
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-gray-500">
              Manage your clinic's therapists, professional
              information and account status.
            </p>
          </div>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#E30613] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#BF0010] active:scale-[0.98]"
          >
            <Plus size={18} />
            Add therapist
          </button>
        </div>

        {/* Statistics */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Total therapists"
            value={therapists.length}
            icon={<Users size={20} />}
          />

          <StatCard
            label="Active therapists"
            value={activeCount}
            icon={<UserRound size={20} />}
          />

          <StatCard
            label="Inactive therapists"
            value={inactiveCount}
            icon={<Power size={20} />}
          />
        </div>

        {/* Search and refresh */}
        <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name, specialization, email..."
              className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-gray-400 focus:border-[#E30613] focus:ring-2 focus:ring-red-100"
            />
          </div>

          <button
            onClick={() => void loadTherapists()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex min-h-64 items-center justify-center">
            <LoaderCircle
              size={30}
              className="animate-spin text-[#E30613]"
            />
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5">
            <p className="font-semibold text-red-700">
              Unable to load therapists
            </p>

            <p className="mt-1 text-sm text-red-600">{error}</p>

            <button
              onClick={() => void loadTherapists()}
              className="mt-4 text-sm font-bold text-red-700 underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* Therapist cards */}
        {!loading && !error && (
          <>
            <div className="mb-4 mt-8 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#171717]">
                Therapist directory
              </h2>

              <span className="text-xs font-medium text-gray-500">
                {filteredTherapists.length} results
              </span>
            </div>

            {filteredTherapists.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-16 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-[#E30613]">
                  <Stethoscope size={25} />
                </div>

                <h3 className="mt-5 font-bold text-gray-900">
                  {search
                    ? "No matching therapists"
                    : "No therapists added yet"}
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
                  {search
                    ? "Try another search term."
                    : "Add your first therapist to start managing clinic schedules."}
                </p>

                {!search && (
                  <button
                    onClick={openCreateModal}
                    className="mt-5 rounded-xl bg-[#E30613] px-5 py-3 text-sm font-semibold text-white"
                  >
                    Add first therapist
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filteredTherapists.map((therapist) => (
                  <div
                    key={therapist.id}
                    className="group rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_3px_15px_rgba(0,0,0,0.025)] transition duration-200 hover:-translate-y-1 hover:border-gray-300 hover:shadow-[0_12px_30px_rgba(0,0,0,0.07)]"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF0F0] text-[#E30613]">
                        <UserRound size={23} />
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                          therapist.is_active
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {therapist.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="mt-5">
                      <h3 className="text-lg font-bold tracking-tight text-[#171717]">
                        {therapist.full_name}
                      </h3>

                      <p className="mt-1 text-sm font-medium text-[#E30613]">
                        {therapist.specialization ||
                          "Physiotherapist"}
                      </p>
                    </div>

                    <div className="mt-5 space-y-3 border-t border-gray-100 pt-4">
                      {therapist.phone && (
                        <div className="flex items-center gap-3 text-sm text-gray-500">
                          <Phone
                            size={16}
                            className="shrink-0 text-gray-400"
                          />
                          <span>{therapist.phone}</span>
                        </div>
                      )}

                      {therapist.email && (
                        <div className="flex min-w-0 items-center gap-3 text-sm text-gray-500">
                          <Mail
                            size={16}
                            className="shrink-0 text-gray-400"
                          />
                          <span className="truncate">
                            {therapist.email}
                          </span>
                        </div>
                      )}

                      {!therapist.phone && !therapist.email && (
                        <p className="text-xs text-gray-400">
                          No contact information added
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex gap-2 border-t border-gray-100 pt-4">
                      <button
                        onClick={() => openEditModal(therapist)}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2.5 text-xs font-semibold text-gray-700 transition hover:border-gray-400 hover:bg-gray-50"
                      >
                        <Pencil size={14} />
                        Edit details
                      </button>

                      <button
                        onClick={() =>
                          void handleToggleStatus(therapist)
                        }
                        disabled={updatingId === therapist.id}
                        title={
                          therapist.is_active
                            ? "Deactivate therapist"
                            : "Activate therapist"
                        }
                        className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition disabled:opacity-50 ${
                          therapist.is_active
                            ? "bg-red-50 text-red-600 hover:bg-red-100"
                            : "bg-green-50 text-green-700 hover:bg-green-100"
                        }`}
                      >
                        {updatingId === therapist.id ? (
                          <LoaderCircle
                            size={15}
                            className="animate-spin"
                          />
                        ) : (
                          <Power size={15} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-[3px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeModal();
            }
          }}
        >
          <div className="my-auto w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-start justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E30613]">
                  Therapist profile
                </p>

                <h2 className="mt-1 text-xl font-bold text-[#171717]">
                  {editingTherapist
                    ? "Edit therapist"
                    : "Add new therapist"}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  Enter the therapist's professional details.
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-5">
                <FormField label="Full name" required>
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={form.full_name}
                    onChange={(event) =>
                      handleInputChange(
                        "full_name",
                        event.target.value
                      )
                    }
                    placeholder="e.g. Dr. Arun Kumar"
                    className="form-input"
                  />
                </FormField>

                <FormField label="Specialization">
                  <input
                    maxLength={150}
                    value={form.specialization || ""}
                    onChange={(event) =>
                      handleInputChange(
                        "specialization",
                        event.target.value
                      )
                    }
                    placeholder="e.g. Orthopedic Physiotherapy"
                    className="form-input"
                  />
                </FormField>

                <FormField label="Phone number">
                  <input
                    maxLength={20}
                    value={form.phone || ""}
                    onChange={(event) =>
                      handleInputChange(
                        "phone",
                        event.target.value
                      )
                    }
                    placeholder="Enter phone number"
                    className="form-input"
                  />
                </FormField>

                <FormField label="Email address">
                  <input
                    type="email"
                    maxLength={254}
                    value={form.email || ""}
                    onChange={(event) =>
                      handleInputChange(
                        "email",
                        event.target.value
                      )
                    }
                    placeholder="therapist@example.com"
                    className="form-input"
                  />
                </FormField>
              </div>

              {formError && (
                <div className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {formError}
                </div>
              )}

              <div className="mt-7 flex gap-3">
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
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#E30613] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#BF0010] disabled:opacity-60"
                >
                  {saving && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                    />
                  )}

                  {saving
                    ? "Saving..."
                    : editingTherapist
                      ? "Save changes"
                      : "Create therapist"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Shared input styling */}
      <style>{`
        .form-input {
          width: 100%;
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          background: #ffffff;
          padding: 12px 14px;
          font-size: 14px;
          color: #171717;
          outline: none;
          transition: border-color 150ms, box-shadow 150ms;
        }

        .form-input:focus {
          border-color: #E30613;
          box-shadow: 0 0 0 3px rgba(227, 6, 19, 0.08);
        }

        .form-input::placeholder {
          color: #a3a3a3;
        }
      `}</style>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">
          {label}
        </p>

        <div className="rounded-xl bg-red-50 p-2.5 text-[#E30613]">
          {icon}
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold tracking-tight text-[#171717]">
        {value}
      </p>
    </div>
  );
}

function FormField({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-semibold text-gray-700">
        {label}
        {required && (
          <span className="ml-1 text-[#E30613]">*</span>
        )}
      </label>

      {children}
    </div>
  );
}
