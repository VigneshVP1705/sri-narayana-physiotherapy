
import { NavLink } from "react-router-dom";
import {
  Activity,
  LayoutDashboard,
  CalendarDays,
  CalendarRange,
  Users,
  Clock3,
  Stethoscope,
  Settings,
} from "lucide-react";

interface StaffUser {
  id: string;
  full_name: string;
  email?: string;
  role: string;
}

interface AdminSidebarProps {
  isMobileSidebarOpen: boolean;
  onClose: () => void;
}

const navigation = [
  {
    title: "WORKSPACE",
    items: [
      {
        label: "Dashboard",
        path: "/admin/dashboard",
        icon: LayoutDashboard,
      },
      {
        label: "Appointments",
        path: "/admin/appointments",
        icon: CalendarDays,
      },
      {
        label: "Calendar",
        path: "/admin/calendar",
        icon: CalendarRange,
      },
      {
        label: "Therapists",
        path: "/admin/therapists",
        icon: Users,
      },
      {
        label: "Availability",
        path: "/admin/availability",
        icon: Clock3,
      },
    ],
  },
  {
    title: "CONFIGURATION",
    items: [
      {
        label: "Services",
        path: "/admin/services",
        icon: Stethoscope,
      },
      {
        label: "Settings",
        path: "/admin/settings",
        icon: Settings,
      },
    ],
  },
];

function getStaffUser(): StaffUser | null {
  try {
    const storedUser = sessionStorage.getItem("staff_user");

    return storedUser
      ? (JSON.parse(storedUser) as StaffUser)
      : null;
  } catch {
    return null;
  }
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function AdminSidebar({
  isMobileSidebarOpen,
  onClose,
}: AdminSidebarProps) {
  const user = getStaffUser();

  const displayName = user?.full_name || "Clinic Administrator";
  const displayRole = user?.role || "Admin";

 
return (
  <div
    className={`
      flex h-full min-h-0 w-full flex-col
      border-r border-gray-200 bg-white
      px-5 py-6
      ${isMobileSidebarOpen ? "shadow-2xl" : ""}
    `}
  >
    {/* Clinic branding */}
    <div className="mb-10 flex shrink-0 items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E30613] text-white">
        <Activity size={24} />
      </div>

      <div className="min-w-0">
        <h1 className="text-base font-bold text-[#171717]">
          Sri Narayana
        </h1>

        <p className="text-[10px] font-semibold tracking-[1.5px] text-gray-500">
          PHYSIOTHERAPY CLINIC
        </p>
      </div>
    </div>

    {/* Navigation */}
    <nav className="min-h-0 flex-1 space-y-8 overflow-y-auto overscroll-contain">
      {navigation.map((group) => (
        <div key={group.title}>
          <p className="mb-3 px-3 text-[10px] font-bold tracking-[1.5px] text-gray-400">
            {group.title}
          </p>

          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? "bg-red-50 text-[#E30613]"
                        : "text-gray-500 hover:bg-gray-50 hover:text-[#171717]"
                    }`
                  }
                >
                  <Icon size={19} strokeWidth={1.8} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>

    {/* Logged-in staff profile */}
    <div className="mt-auto shrink-0 border-t border-gray-100 pt-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-sm font-bold text-[#E30613]">
          {getInitials(displayName) || "A"}
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-gray-800">
            {displayName}
          </p>

          <p className="text-xs capitalize text-gray-400">
            {displayRole}
          </p>
        </div>
      </div>
    </div>
  </div>
);

}

export default AdminSidebar;
