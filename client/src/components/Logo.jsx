import React from "react";

export const LogoIcon = ({ size = 38, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`shrink-0 drop-shadow-sm ${className}`}
  >
    <defs>
      <linearGradient id="emsGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FB923C" />
        <stop offset="50%" stopColor="#F97316" />
        <stop offset="100%" stopColor="#C2410C" />
      </linearGradient>
      <linearGradient id="emsGrad2" x1="100%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#FFEDD5" />
        <stop offset="100%" stopColor="#FED7AA" />
      </linearGradient>
      <linearGradient id="emsGradDark" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#9A3412" />
        <stop offset="100%" stopColor="#7C2D12" />
      </linearGradient>
      <filter id="emsGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#EA580C" floodOpacity="0.3" />
      </filter>
    </defs>

    {/* Outer Rounded Hexagon / Shield Backdrop */}
    <rect
      x="3"
      y="3"
      width="42"
      height="42"
      rx="12"
      fill="url(#emsGrad1)"
      filter="url(#emsGlow)"
    />

    {/* Subtle Inner Highlight Rim */}
    <rect
      x="4"
      y="4"
      width="40"
      height="40"
      rx="11"
      stroke="#FFFFFF"
      strokeOpacity="0.25"
      strokeWidth="1.5"
      fill="none"
    />

    {/* Central Graphic: Dynamic People & Hierarchy Network */}
    {/* Top Node (Leader / Central Admin) */}
    <circle cx="24" cy="15" r="3.5" fill="#FFFFFF" />
    
    {/* Left Node (Team / Staff) */}
    <circle cx="15" cy="30" r="3" fill="url(#emsGrad2)" />
    
    {/* Right Node (Department / Operations) */}
    <circle cx="33" cy="30" r="3" fill="url(#emsGrad2)" />

    {/* Interconnecting Geometric Bridges */}
    <path
      d="M24 18.5 L15 27"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeOpacity="0.9"
    />
    <path
      d="M24 18.5 L33 27"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeOpacity="0.9"
    />
    <path
      d="M18 30 L30 30"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinecap="round"
      strokeDasharray="2 2"
      strokeOpacity="0.8"
    />

    {/* Base Core Pulse Dot */}
    <circle cx="24" cy="34" r="2" fill="#FFFFFF" opacity="0.9" />
  </svg>
);

export const BrandLogo = ({ size = 40, showSubtitle = true, inverted = false }) => {
  return (
    <div className="flex items-center gap-3 select-none">
      <LogoIcon size={size} />
      <div className="flex flex-col">
        <div className="flex items-center gap-1.5 leading-none">
          <span
            className={`font-black tracking-tight text-lg ${
              inverted ? "text-white" : "text-gray-900"
            }`}
          >
            EMS
          </span>
          <span className="text-primary-500 font-extrabold text-lg">
            Nexus
          </span>
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-orange-100/80 text-primary-700 border border-orange-200/60 ml-0.5">
            PRO
          </span>
        </div>
        {showSubtitle && (
          <span className="text-[11px] font-medium text-gray-500 tracking-wide mt-1">
            Enterprise Workforce Suite
          </span>
        )}
      </div>
    </div>
  );
};

export default BrandLogo;
