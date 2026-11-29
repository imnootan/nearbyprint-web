import React from 'react'

interface LogoLoaderProps {
  size?: number
  label?: string
  labelClassName?: string
}

export const LogoLoader: React.FC<LogoLoaderProps> = ({
  size = 160,
  label,
  labelClassName = 'text-xs font-semibold tracking-wider uppercase text-slate-400',
}) => {
  const scale = size / 260
  return (
    <div className="flex flex-col items-center justify-center gap-5">
      <div style={{ width: size, height: size }} className="relative flex items-center justify-center">
        <div
          className="np-loader-wrapper"
          style={{ transform: `scale(${scale})`, transformOrigin: 'center' }}
        >
          <div className="np-glow-ring" />
          <div className="np-logo-grid">
            {/* 1. Top-Left: Printer */}
            <div className="np-tile np-tile-printer">
              <svg viewBox="0 0 64 64" fill="none">
                <path d="M22 12H36L42 18V23H22V12Z" fill="white" />
                <rect x="12" y="23" width="40" height="17" rx="4" fill="white" />
                <circle cx="46" cy="28" r="1.8" fill="#ef5350" />
                <rect x="21" y="34" width="22" height="17" rx="1" fill="white" stroke="#ef5350" strokeWidth="2.5" />
                <line x1="25" y1="39" x2="39" y2="39" stroke="#ef5350" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="25" y1="43" x2="35" y2="43" stroke="#ef5350" strokeWidth="2.2" strokeLinecap="round" />
                <line x1="25" y1="47" x2="38" y2="47" stroke="#ef5350" strokeWidth="2.2" strokeLinecap="round" />
              </svg>
            </div>

            {/* 2. Top-Right: Nearby Location Search */}
            <div className="np-tile np-tile-location">
              <svg viewBox="0 0 64 64" fill="none">
                <path className="np-signal-wave" d="M15 21C11.5 25.5 11.5 32.5 15 37" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <path className="np-signal-wave" d="M49 21C52.5 25.5 52.5 32.5 49 37" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M32 13C23.7 13 17 19.7 17 28C17 38.5 32 52 32 52C32 52 47 38.5 47 28C47 19.7 40.3 13 32 13Z" fill="white" />
                <circle cx="31" cy="27" r="6" stroke="#00b894" strokeWidth="2.8" />
                <line x1="35.5" y1="31.5" x2="40" y2="36" stroke="#00b894" strokeWidth="2.8" strokeLinecap="round" />
              </svg>
            </div>

            {/* 3. Bottom-Left: Mobile Print */}
            <div className="np-tile np-tile-mobile">
              <svg viewBox="0 0 64 64" fill="none">
                <path className="np-signal-wave" d="M14 25C12 29 12 35 14 39" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <path className="np-signal-wave" d="M50 25C52 29 52 35 50 39" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="20" y="10" width="24" height="44" rx="4" fill="white" />
                <rect x="23" y="16" width="18" height="30" fill="#f1c438" />
                <circle cx="32" cy="50" r="2" fill="#f1c438" />
                <rect x="27" y="22" width="10" height="4" fill="white" />
                <rect x="25" y="26" width="14" height="7" rx="1.5" fill="white" />
                <rect x="27" y="33" width="10" height="6" fill="white" />
              </svg>
            </div>

            {/* 4. Bottom-Right: Secure Document & Lock */}
            <div className="np-tile np-tile-secure">
              <svg viewBox="0 0 64 64" fill="none">
                <path d="M18 14H35L43 22V48H18V14Z" stroke="white" strokeWidth="2.8" strokeLinejoin="round" />
                <path d="M30 22L38 25.5V31.5C38 36.5 34.5 40.5 30 42C25.5 40.5 22 36.5 22 31.5V25.5L30 22Z" fill="white" />
                <rect x="27.5" y="30.5" width="5" height="4.5" rx="1" fill="#ff7a59" />
                <path d="M28.5 30.5V29C28.5 28.2 29.2 27.5 30 27.5C30.8 27.5 31.5 28.2 31.5 29V30.5" stroke="#ff7a59" strokeWidth="1.3" />
                <rect x="37" y="39" width="12" height="10" rx="2" fill="white" />
                <path d="M40 39V36.5C40 34.8 41.3 33.5 43 33.5C44.7 33.5 46 34.8 46 36.5V39" stroke="white" strokeWidth="2.5" />
                <circle cx="43" cy="43.5" r="1.3" fill="#ff7a59" />
              </svg>
            </div>
          </div>
        </div>
      </div>
      {label && <div className={labelClassName}>{label}</div>}
    </div>
  )
}
