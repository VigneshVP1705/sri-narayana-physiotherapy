/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, ChevronDown, LogOut, Menu, CheckCircle2 } from "lucide-react";
import { getDashboardStats, type StaffSession } from "../../services/api";

interface AdminHeaderProps {
  onMenuClick: () => void;
}

const pageTitles: Record<string, string> = {
  "/admin/dashboard": "Dashboard",
  "/admin/appointments": "Appointments",
  "/admin/therapists": "Therapists",
  "/admin/calendar": "Calendar",
  "/admin/availability": "Availability",
  "/admin/services": "Services",
  "/admin/settings": "Settings",
};

interface StaffUser {
  full_name: string;
  role: string;
}

function getStaffUser(): StaffUser | null {
  try {
    const storedUser = sessionStorage.getItem("staff_user");

    return storedUser ? (JSON.parse(storedUser) as StaffUser) : null;
  } catch {
    return null;
  }
}

function AdminHeader({ onMenuClick }: AdminHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  const getAccessToken = (): string | null => {
    try {
      const storedSession = sessionStorage.getItem("staff_session");

      if (!storedSession) return null;

      const session = JSON.parse(storedSession) as StaffSession;

      return session.access_token || null;
    } catch {
      return null;
    }
  };

  const accessToken = getAccessToken();
  const user = getStaffUser();
  const [profileOpen, setProfileOpen] = useState(false);

  const pageTitle = pageTitles[location.pathname] || "Clinic Management";

  const fetchPendingCount = useCallback(async () => {
    if (!accessToken) return;

    setNotificationsLoading(true);

    try {
      const response = await getDashboardStats(accessToken);

      setPendingCount(response.data.pending_appointments);
    } catch (error) {
      console.error("Unable to fetch notifications:", error);
    } finally {
      setNotificationsLoading(false);
    }
  }, [accessToken]);


useEffect(() => {
  void fetchPendingCount();
}, [fetchPendingCount, location.pathname]);




  const handleLogout = () => {
    sessionStorage.removeItem("staff_user");
    sessionStorage.removeItem("staff_session");

    navigate("/admin/login", { replace: true });
  };

  return (
   <header className="top-0 z-30 flex h-[72px] w-full shrink-0 items-center justify-between border-b border-gray-200 bg-white/95 px-5 backdrop-blur-md sm:px-8">
      {/* Left section */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={22} />
        </button>

        <div>
          <div className="hidden text-xs text-gray-400 sm:block">
            Clinic Management / {pageTitle}
          </div>

          <h2 className="text-base font-bold text-[#171717] sm:mt-1 sm:text-lg">
            {pageTitle}
          </h2>
        </div>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-3">
        {/* Notifications placeholder */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificationOpen((previous) => !previous);
              void fetchPendingCount();
            }}
            className="relative rounded-xl border border-gray-200 p-2.5 text-gray-500 transition hover:bg-gray-50"
            aria-label="Notifications"
            aria-expanded={notificationOpen}
          >
            <Bell size={19} />

            {pendingCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E30613] px-1 text-[10px] font-bold text-white">
                {pendingCount > 99 ? "99+" : pendingCount}
              </span>
            )}
          </button>

          {notificationOpen && (
            <div className="absolute right-0 top-full z-[100] mt-3 w-[min(320px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-gray-100 px-4 py-4">
                <h3 className="text-sm font-bold text-gray-800">
                  Notifications
                </h3>

                {pendingCount > 0 && (
                  <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-[#E30613]">
                    {pendingCount} pending
                  </span>
                )}
              </div>

              <div className="p-4">
                {notificationsLoading ? (
                  <p className="py-4 text-center text-sm text-gray-400">
                    Checking notifications...
                  </p>
                ) : pendingCount > 0 ? (
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                      <Bell size={18} />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        Pending appointments
                      </p>

                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        {pendingCount} appointment
                        {pendingCount === 1 ? " is" : "s are"} awaiting clinic
                        confirmation.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="py-5 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-green-50 text-green-600">
                      <CheckCircle2 size={22} />
                    </div>

                    <p className="mt-3 text-sm font-semibold text-gray-800">
                      You're all caught up!
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      No pending appointment requests.
                    </p>
                  </div>
                )}
              </div>

              <div className="border-t border-gray-100 p-3">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationOpen(false);
                    navigate("/admin/appointments");
                  }}
                  className="w-full rounded-xl bg-gray-50 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-red-50 hover:text-[#E30613]"
                >
                  View appointments →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Profile dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((previous) => !previous)}
            className="flex items-center gap-2 rounded-xl p-2 transition hover:bg-gray-50"
            aria-expanded={profileOpen}
            aria-label="Open profile menu"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-sm font-bold text-[#E30613]">
              {user?.full_name
                ?.trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase())
                .join("") || "A"}
            </div>

            <div className="hidden text-left sm:block">
              <p className="text-sm font-semibold text-gray-800">
                {user?.full_name || "Clinic Admin"}
              </p>

              <p className="text-xs capitalize text-gray-400">
                {user?.role || "Admin"}
              </p>
            </div>

            <ChevronDown
              size={16}
              className={`hidden text-gray-400 transition sm:block ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-xl border border-gray-200 bg-white py-2 shadow-lg">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 px-4 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50"
              >
                <LogOut size={17} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default AdminHeader;
