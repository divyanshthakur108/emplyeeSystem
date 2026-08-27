import React, { useState, useEffect } from "react";
import { BrandLogo } from "./Logo";

export const Navbar = ({
  user,
  onLogout,
  onToggleMobileSidebar,
  notifications = [],
  onMarkAllRead,
  onClearNotifications,
}) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showNotifications, setShowNotifications] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const cleanName = (name) => {
    if (!name) return "User";
    return name.replace(/\s*\((Employee|Admin|HR|Administrator|HR Manager)\)\s*/gi, "").trim();
  };

  const displayName = cleanName(user?.name);
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const getRoleConfig = (role) => {
    switch (role) {
      case "admin":
        return {
          label: "Admin Console",
          badge: "bg-red-50 text-red-700 border-red-200 ring-red-500/10",
          icon: "🛡️",
        };
      case "hr":
        return {
          label: "HR Management",
          badge: "bg-amber-50 text-amber-800 border-amber-200 ring-amber-500/10",
          icon: "👥",
        };
      default:
        return {
          label: "Employee Portal",
          badge: "bg-orange-50 text-primary-700 border-orange-200 ring-orange-500/10",
          icon: "👤",
        };
    }
  };

  const roleConfig = getRoleConfig(user?.role);

  return (
    <>
      <header className="h-16 md:h-17 bg-white/95 backdrop-blur-md border-b border-gray-200/90 flex items-center justify-between px-3.5 sm:px-6 sticky top-0 z-40 shadow-xs transition-all duration-200">
        {/* Left: Mobile Drawer Hamburger & Premium Brand Logo */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="md:hidden p-2 rounded-xl text-gray-600 hover:text-gray-900 hover:bg-gray-100/90 border border-gray-200/80 transition duration-150 cursor-pointer flex items-center justify-center"
            aria-label="Open mobile navigation menu"
            title="Toggle Menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="hidden sm:block">
            <BrandLogo size={38} showSubtitle={true} />
          </div>
          <div className="sm:hidden">
            <BrandLogo size={32} showSubtitle={false} />
          </div>
        </div>

        {/* Center: Live Sync & Quick Status Bar */}
        <div className="hidden lg:flex items-center gap-3">
          {/* Real-time Pulse Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50/90 border border-gray-200/70 rounded-full text-xs text-gray-600 shadow-2xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-semibold text-gray-800">
              {currentTime.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </span>
            <span className="text-gray-300">|</span>
            <span className="text-gray-500">
              {currentTime.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}
            </span>
          </div>

          {/* Operational Shift Pill */}
          <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 bg-orange-50/60 border border-orange-200/60 rounded-full text-xs text-orange-900 font-medium">
            <span>🕒</span>
            <span>General Shift (09:00 – 18:00)</span>
          </div>
        </div>

        {/* Right: Notifications, Profile Pill, & Logout */}
        <div className="flex items-center gap-3.5">
          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 rounded-xl text-gray-500 hover:text-gray-900 hover:bg-gray-100/80 transition duration-150 relative cursor-pointer"
              title="System Alerts & Notifications"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              {/* Unread Counter Badge */}
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary-500 text-[10px] font-bold text-white ring-2 ring-white animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-gray-200/80 p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between pb-2.5 border-b border-gray-100 mb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-900 uppercase tracking-wider">System Notifications</span>
                    {unreadCount > 0 && (
                      <span className="text-[10px] font-bold text-primary-600 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200/60">
                        {unreadCount} New
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    {unreadCount > 0 && (
                      <button
                        onClick={onMarkAllRead}
                        className="text-primary-600 hover:text-primary-700 font-semibold cursor-pointer"
                      >
                        Read all
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        onClick={onClearNotifications}
                        className="text-gray-400 hover:text-gray-600 cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2 text-xs max-h-72 overflow-y-auto">
                  {notifications.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border transition cursor-pointer relative ${
                        item.unread
                          ? "bg-orange-50/40 border-orange-200/70"
                          : "bg-gray-50/50 border-gray-100 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-bold text-gray-900">
                          <span>{item.icon || "🔔"}</span>
                          <span>{item.title}</span>
                        </div>
                        <span className="text-[10px] text-gray-400 font-medium shrink-0">{item.time}</span>
                      </div>
                      <p className="text-gray-600 text-[11px] mt-1 leading-normal">{item.message}</p>
                      {item.unread && (
                        <span className="absolute top-3 right-3 w-1.5 h-1.5 bg-primary-500 rounded-full"></span>
                      )}
                    </div>
                  ))}

                  {notifications.length === 0 && (
                    <div className="p-6 text-center text-xs text-gray-400">
                      No notifications yet. Team activities will appear here in real-time.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="h-6 w-px bg-gray-200 hidden sm:block"></div>

          {/* User Profile Card */}
          <div className="flex items-center gap-3 pl-1">
            {/* Avatar with Gradient Border */}
            <div className="relative">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-orange-600 text-white font-bold text-xs flex items-center justify-center shadow-sm shadow-primary-500/25 ring-2 ring-primary-500/15">
                {initials}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></span>
            </div>

            {/* User Details */}
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-bold text-gray-900 leading-tight flex items-center gap-1.5">
                {displayName}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ring-1 ${roleConfig.badge}`}>
                  <span>{roleConfig.icon}</span>
                  <span>{user?.role}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Designer Logout Button */}
          <button
            onClick={() => setShowLogoutConfirm(true)}
            className="group relative inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-gray-600 hover:text-red-600 bg-gray-50/90 hover:bg-red-50/90 border border-gray-200/80 hover:border-red-200/90 shadow-2xs hover:shadow-sm hover:shadow-red-500/10 active:scale-95 transition-all duration-200 cursor-pointer ml-1 select-none"
            title="Sign Out of Session"
          >
            {/* Smooth SVG Door Exit Vector Icon */}
            <svg
              className="w-4 h-4 text-gray-400 group-hover:text-red-500 group-hover:translate-x-0.5 transition-all duration-200 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              viewBox="0 0 24 24"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="hidden md:inline font-medium tracking-wide">Logout</span>
          </button>
        </div>
      </header>

      {/* Modern Confirmation Modal */}
      {showLogoutConfirm && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-gray-200/80 p-6 max-w-sm w-full text-center animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-3.5 border border-red-100 shadow-inner">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-gray-900 mb-1.5">
              Sign Out Confirmation
            </h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Are you sure you want to end your active session for <strong>{displayName}</strong>?
            </p>
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-xl transition duration-150 cursor-pointer"
              >
                Stay Logged In
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  onLogout();
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl shadow-sm shadow-red-600/25 transition duration-150 cursor-pointer"
              >
                Yes, Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
