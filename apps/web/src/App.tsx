import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import BookingPage from "./pages/Booking/BookingPage";

import AdminLoginPage from "./pages/Admin/AdminLoginPage";
import AdminDashboardPage from "./pages/Admin/AdminDashboardPage";
import AdminAppointmentsPage from "./pages/Admin/AdminAppointmentsPage";
import AdminTherapistsPage from "./pages/Admin/AdminTherapistsPage";
import AdminAvailabilityPage from "./pages/Admin/AdminAvailabilityPage";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import AdminLayout from "./layouts/AdminLayout";
import AdminCalendarPage from "./pages/Admin/AdminCalendarPage";
import HomePage from "./pages/Home/HomePage";
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/book-appointment" element={<BookingPage />} />

        {/* Admin login */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Protected admin area */}
        <Route element={<ProtectedRoute />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />

            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="appointments" element={<AdminAppointmentsPage />} />
            <Route path="therapists" element={<AdminTherapistsPage />} />
            <Route path="availability" element={<AdminAvailabilityPage />} />
            <Route path="calendar" element={<AdminCalendarPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
