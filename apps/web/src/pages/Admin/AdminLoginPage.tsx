
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { staffLogin } from "../../services/api";

export default function AdminLoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await staffLogin({
        email: email.trim(),
        password,
      });

      if (!response.success) {
        throw new Error(response.message || "Login failed");
      }

      // Temporary session storage for frontend integration.
      sessionStorage.setItem(
        "staff_user",
        JSON.stringify(response.data.user)
      );

      sessionStorage.setItem(
        "staff_session",
        JSON.stringify(response.data.session)
      );

      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F7F7F5] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">

        {/* Branding */}
        <div className="text-center mb-9">
          <div className="w-14 h-14 bg-[#E30613] rounded-2xl flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
            SN
          </div>

          <h1 className="text-2xl font-bold text-[#171717]">
            Sri Narayana
          </h1>

          <p className="text-sm text-gray-500 mt-1">
            Physiotherapy Clinic
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-3xl shadow-xl shadow-black/5 border border-gray-100 p-8 sm:p-10">

          <div className="mb-8">
            <p className="text-xs uppercase tracking-[0.2em] text-[#E30613] font-semibold mb-3">
              Staff Portal
            </p>

            <h2 className="text-3xl font-bold text-[#171717]">
              Welcome back
            </h2>

            <p className="text-sm text-gray-500 mt-2">
              Sign in to manage clinic appointments.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@example.com"
                  autoComplete="username"
                  required
                  className="w-full h-12 pl-11 pr-4 rounded-xl border border-gray-200 outline-none focus:border-[#E30613] focus:ring-2 focus:ring-red-100 transition"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="w-full h-12 pl-11 pr-12 rounded-xl border border-gray-200 outline-none focus:border-[#E30613] focus:ring-2 focus:ring-red-100 transition"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div
                role="alert"
                className="bg-red-50 border border-red-100 text-red-700 rounded-xl px-4 py-3 text-sm"
              >
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-[#E30613] hover:bg-[#C9000B] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition shadow-lg shadow-red-600/15"
            >
              {loading ? "Signing in..." : "Sign in to Dashboard"}
            </button>

          </form>
        </div>

        <p className="text-center text-xs text-gray-400 mt-7">
          Sri Narayana Physiotherapy Clinic · Staff Access
        </p>
      </div>
    </main>
  );
}
