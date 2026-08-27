import { useState } from "react";
import api from "../services/api";
import { BrandLogo } from "../components/Logo";

const Login = ({ onLoginSuccess }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "employee",
  });

  const [message, setMessage] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setMessage({ text: "", type: "" });

      if (isRegister) {
        // Register API call
        await api.post("/auth/register", {
          name: formData.name,
          email: formData.email,
          password: formData.password,
          role: formData.role,
        });

        // Immediately login with credentials
        const loginRes = await api.post("/auth/login", {
          email: formData.email,
          password: formData.password,
        });

        localStorage.setItem("token", loginRes.data.token);
        localStorage.setItem("user", JSON.stringify(loginRes.data.user));

        setMessage({
          text: `Account created! Welcome, ${loginRes.data.user.name}!`,
          type: "success",
        });

        if (onLoginSuccess) {
          onLoginSuccess(loginRes.data.user);
        }
      } else {
        // Login API call
        const response = await api.post("/auth/login", {
          email: formData.email,
          password: formData.password,
        });

        localStorage.setItem("token", response.data.token);
        localStorage.setItem("user", JSON.stringify(response.data.user));

        setMessage({
          text: `Welcome back, ${response.data.user.name}! Login successful.`,
          type: "success",
        });

        if (onLoginSuccess) {
          onLoginSuccess(response.data.user);
        }
      }
    } catch (error) {
      console.error(error);
      setMessage({
        text:
          error.response?.data?.message ||
          (isRegister ? "Registration failed" : "Invalid email or password"),
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (email, password) => {
    setIsRegister(false);
    setFormData({ ...formData, email, password });
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-orange-50/70 via-gray-50 to-orange-100/30 p-4 sm:p-6">
      <div className="bg-white rounded-2xl shadow-xl shadow-orange-950/5 border border-gray-100 p-8 sm:p-10 max-w-md w-full transition-all duration-200">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="mb-4">
            <BrandLogo size={46} showSubtitle={false} />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-primary-600 bg-orange-50 border border-orange-200/60 px-3 py-0.5 rounded-full mb-2.5">
            Enterprise Workforce Suite
          </span>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            {isRegister ? "Create an Account" : "Welcome Back"}
          </h1>
          <p className="text-sm text-gray-500 mt-1 max-w-xs">
            {isRegister
              ? "Join the organization management portal"
              : "Sign in to manage your workforce, leaves, and attendance"}
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-gray-100/80 p-1 rounded-xl mb-6 border border-gray-200/50">
          <button
            type="button"
            onClick={() => {
              setIsRegister(false);
              setMessage({ text: "", type: "" });
            }}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-150 ${
              !isRegister
                ? "bg-white text-primary-600 shadow-sm"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRegister(true);
              setMessage({ text: "", type: "" });
            }}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition-all duration-150 ${
              isRegister
                ? "bg-white text-primary-600 shadow-sm"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Register
          </button>
        </div>

        {/* Feedback Alert */}
        {message.text && (
          <div
            className={`mb-6 p-3.5 rounded-xl text-sm border flex items-start gap-2.5 ${
              message.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            <span className="text-base leading-none mt-0.5">
              {message.type === "success" ? "✓" : "⚠️"}
            </span>
            <div className="flex-1 font-medium">{message.text}</div>
          </div>
        )}

        {/* Main Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Rahul Sharma"
                required
                className="w-full px-3.5 py-2.5 bg-gray-50/50 border border-gray-200 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:bg-white focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition duration-150"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="e.g. rahul@gmail.com"
              required
              className="w-full px-3.5 py-2.5 bg-gray-50/50 border border-gray-200 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:bg-white focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition duration-150"
            />
          </div>

          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                System Role
              </label>
              <select
                name="role"
                value={formData.role}
                onChange={handleChange}
                className="w-full px-3.5 py-2.5 bg-gray-50/50 border border-gray-200 rounded-lg text-gray-800 text-sm focus:bg-white focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition duration-150"
              >
                <option value="employee">Employee (Standard Portal Access)</option>
                <option value="hr">HR Manager (Personnel & Leaves)</option>
                <option value="admin">Administrator (Full Access)</option>
              </select>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-xs font-medium text-primary-600 hover:text-primary-700 focus:outline-none"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder={isRegister ? "Minimum 8 characters" : "Enter your password"}
              required
              minLength={8}
              className="w-full px-3.5 py-2.5 bg-gray-50/50 border border-gray-200 rounded-lg text-gray-800 text-sm placeholder-gray-400 focus:bg-white focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition duration-150"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 px-4 bg-primary-500 hover:bg-primary-600 active:bg-primary-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg shadow-md shadow-primary-500/25 transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg
                  className="animate-spin h-4 w-4 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                {isRegister ? "Creating Account..." : "Authenticating..."}
              </span>
            ) : isRegister ? (
              "Complete Registration →"
            ) : (
              "Sign In to Dashboard →"
            )}
          </button>
        </form>

        {/* Quick Demo Fill Helper (Only for Sign In) */}
        {!isRegister && (
          <div className="mt-8 pt-6 border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider text-center mb-3">
              Quick Fill Sample Accounts (1-Click)
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              <button
                type="button"
                onClick={() => fillCredentials("admin@company.com", "Admin@1234")}
                className="px-3 py-1.5 bg-red-50 hover:bg-red-100/80 border border-red-200/80 text-red-700 text-xs font-semibold rounded-lg transition duration-150 cursor-pointer"
              >
                🛡️ Admin
              </button>
              <button
                type="button"
                onClick={() => fillCredentials("hr@company.com", "Hr@123456")}
                className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100/80 border border-amber-200/80 text-amber-800 text-xs font-semibold rounded-lg transition duration-150 cursor-pointer"
              >
                👥 HR Manager
              </button>
              <button
                type="button"
                onClick={() => fillCredentials("rahul@gmail.com", "12345678")}
                className="px-3 py-1.5 bg-orange-50 hover:bg-orange-100/80 border border-orange-200/80 text-primary-700 text-xs font-semibold rounded-lg transition duration-150 cursor-pointer"
              >
                👤 Employee
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;