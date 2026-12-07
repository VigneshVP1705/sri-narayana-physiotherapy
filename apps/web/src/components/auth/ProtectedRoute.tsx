
import { Navigate, Outlet } from "react-router-dom";
import type { StaffUser, StaffSession } from "../../services/api";

function isSessionExpired(session: StaffSession | null): boolean {
  if (!session?.access_token || !session?.expires_at) {
    return true;
  }

  return session.expires_at <= Math.floor(Date.now() / 1000);
}

export default function ProtectedRoute() {
  const userValue = sessionStorage.getItem("staff_user");
  const sessionValue = sessionStorage.getItem("staff_session");

  let user: StaffUser | null = null;
  let session: StaffSession | null = null;

  try {
    if (userValue && sessionValue) {
      user = JSON.parse(userValue) as StaffUser;
      session = JSON.parse(sessionValue) as StaffSession;
    }
  } catch {
    user = null;
    session = null;
  }

  const isValidAdmin =
    user?.role === "admin" && !isSessionExpired(session);

  if (!isValidAdmin) {
    sessionStorage.removeItem("staff_user");
    sessionStorage.removeItem("staff_session");

    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}
