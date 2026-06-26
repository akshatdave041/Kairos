import React from "react";

interface LogoProps {
  className?: string;
  size?: number;
}

export function KairosLogoIcon({ className = "", size = 48 }: LogoProps) {
  return (
    <svg
      id="kairos-logo-icon"
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`select-none ${className}`}
    >
      <defs>
        {/* Deep, rich high-tech gradient matching the uploaded logo */}
        <linearGradient id="kairos-grad" x1="10%" y1="10%" x2="90%" y2="90%">
          <stop offset="0%" stopColor="#7E22CE" /> {/* Violet */}
          <stop offset="35%" stopColor="#4F46E5" /> {/* Indigo */}
          <stop offset="70%" stopColor="#2563EB" /> {/* Blue */}
          <stop offset="100%" stopColor="#06B6D4" /> {/* Cyan */}
        </linearGradient>
        
        {/* Glow effect for high-tech look */}
        <filter id="kairos-glow" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Outer clock ring with ticks */}
      <circle
        cx="100"
        cy="100"
        r="84"
        stroke="url(#kairos-grad)"
        strokeWidth="5"
        strokeDasharray="18 8 36 8 8 8"
        strokeLinecap="round"
        fill="none"
      />
      <circle
        cx="100"
        cy="100"
        r="74"
        stroke="url(#kairos-grad)"
        strokeWidth="1.5"
        strokeOpacity="0.4"
        strokeDasharray="4 4"
        fill="none"
      />

      {/* Clock ticks on inner bounds */}
      <line x1="100" y1="22" x2="100" y2="30" stroke="url(#kairos-grad)" strokeWidth="3" strokeLinecap="round" />
      <line x1="100" y1="170" x2="100" y2="178" stroke="url(#kairos-grad)" strokeWidth="3" strokeLinecap="round" />
      <line x1="22" y1="100" x2="30" y2="100" stroke="url(#kairos-grad)" strokeWidth="3" strokeLinecap="round" />
      <line x1="170" y1="100" x2="178" y2="100" stroke="url(#kairos-grad)" strokeWidth="3" strokeLinecap="round" />

      {/* Additional high-tech outer nodes */}
      <circle cx="100" cy="16" r="3" fill="#06B6D4" />
      <circle cx="100" cy="184" r="3.5" fill="#7E22CE" />
      <circle cx="16" cy="100" r="3.5" fill="#7E22CE" />
      <circle cx="184" cy="100" r="3.5" fill="#06B6D4" />
      
      {/* Brain hemispheres stylized as node connections */}
      {/* Left hemisphere (Purple-ish side) */}
      <path
        d="M 94 62 C 78 62, 70 72, 70 82 C 60 84, 58 96, 62 102 C 54 110, 60 124, 72 124 C 76 134, 88 138, 94 130 C 94 116, 94 102, 94 62 Z"
        stroke="url(#kairos-grad)"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
        strokeOpacity="0.8"
      />
      
      {/* Left Hemishere internal neural connections */}
      <line x1="94" y1="74" x2="74" y2="82" stroke="url(#kairos-grad)" strokeWidth="2" strokeOpacity="0.7" />
      <line x1="74" y1="82" x2="64" y2="98" stroke="url(#kairos-grad)" strokeWidth="2" strokeOpacity="0.7" />
      <line x1="94" y1="96" x2="78" y2="104" stroke="url(#kairos-grad)" strokeWidth="2" strokeOpacity="0.7" />
      <line x1="78" y1="104" x2="72" y2="120" stroke="url(#kairos-grad)" strokeWidth="2" strokeOpacity="0.7" />
      <line x1="94" y1="116" x2="84" y2="126" stroke="url(#kairos-grad)" strokeWidth="2" strokeOpacity="0.7" />

      {/* Right hemisphere (Teal-blue side) */}
      <path
        d="M 106 62 C 122 62, 130 72, 130 82 C 140 84, 142 96, 138 102 C 146 110, 140 124, 128 124 C 124 134, 112 138, 106 130 C 106 116, 106 102, 106 62 Z"
        stroke="url(#kairos-grad)"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
        strokeOpacity="0.8"
      />

      {/* Right Hemisphere internal neural connections */}
      <line x1="106" y1="74" x2="126" y2="82" stroke="url(#kairos-grad)" strokeWidth="2" strokeOpacity="0.7" />
      <line x1="126" y1="82" x2="136" y2="98" stroke="url(#kairos-grad)" strokeWidth="2" strokeOpacity="0.7" />
      <line x1="106" y1="96" x2="122" y2="104" stroke="url(#kairos-grad)" strokeWidth="2" strokeOpacity="0.7" />
      <line x1="122" y1="104" x2="128" y2="120" stroke="url(#kairos-grad)" strokeWidth="2" strokeOpacity="0.7" />
      <line x1="106" y1="116" x2="116" y2="126" stroke="url(#kairos-grad)" strokeWidth="2" strokeOpacity="0.7" />

      {/* Neural nodes / circles */}
      <circle cx="74" cy="82" r="4.5" fill="#4F46E5" stroke="#fff" strokeWidth="1" />
      <circle cx="64" cy="98" r="4" fill="#7E22CE" stroke="#fff" strokeWidth="1" />
      <circle cx="78" cy="104" r="5" fill="#2563EB" stroke="#fff" strokeWidth="1" />
      <circle cx="72" cy="120" r="4" fill="#06B6D4" stroke="#fff" strokeWidth="1" />
      
      <circle cx="126" cy="82" r="4.5" fill="#2563EB" stroke="#fff" strokeWidth="1" />
      <circle cx="136" cy="98" r="4" fill="#06B6D4" stroke="#fff" strokeWidth="1" />
      <circle cx="122" cy="104" r="5" fill="#4F46E5" stroke="#fff" strokeWidth="1" />
      <circle cx="128" cy="120" r="4" fill="#7E22CE" stroke="#fff" strokeWidth="1" />

      {/* The main clock hand splitting diagonal line that cuts from bottom-left to top-right */}
      <g filter="url(#kairos-glow)">
        <line
          x1="55"
          y1="145"
          x2="151"
          y2="49"
          stroke="url(#kairos-grad)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* Double-prong circuit end effect at top right */}
        <line
          x1="145"
          y1="45"
          x2="155"
          y2="35"
          stroke="url(#kairos-grad)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="155" cy="35" r="4" fill="#06B6D4" stroke="#fff" strokeWidth="1" />
        
        {/* Bottom left circuit line offset */}
        <line
          x1="55"
          y1="145"
          x2="45"
          y2="155"
          stroke="url(#kairos-grad)"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="45" cy="155" r="4" fill="#7E22CE" stroke="#fff" strokeWidth="1" />
      </g>

      {/* Clock hand central joint node */}
      <circle cx="100" cy="100" r="8" fill="#2563EB" stroke="#fff" strokeWidth="2" />
      <circle cx="100" cy="100" r="3.5" fill="#fff" />
    </svg>
  );
}

export function KairosLogoHorizontal({ className = "", size = 36 }: LogoProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <KairosLogoIcon size={size} />
      <div className="flex flex-col select-none">
        {/* Futuristic wordmark "KAIROS" */}
        <span className="text-xl font-extrabold tracking-[0.2em] text-slate-900 leading-none flex items-center">
          K<span className="text-[#4F46E5]">A</span>IROS
        </span>
        <span className="text-[9px] font-mono tracking-wider text-slate-500 uppercase mt-0.5">
          TIME ENGINE
        </span>
      </div>
    </div>
  );
}

export function KairosLogoFull({ className = "", size = 120 }: LogoProps) {
  return (
    <div className={`flex flex-col items-center text-center justify-center ${className}`}>
      {/* Icon */}
      <div className="relative group transition-all duration-500 hover:scale-105">
        {/* Radial backing aura */}
        <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/10 to-cyan-500/10 rounded-full blur-2xl scale-125 opacity-70 group-hover:opacity-100 transition-all duration-500" />
        <KairosLogoIcon size={size} className="relative z-10" />
      </div>

      {/* Futuristic Wordmark */}
      <h2 className="text-4xl sm:text-5xl font-black tracking-[0.3em] text-slate-950 mt-6 mb-2 flex items-center justify-center pl-[0.3em]">
        K<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#4F46E5] to-[#2563EB]">A</span>IROS
      </h2>

      {/* Elegant Serif Tagline */}
      <p className="text-xs sm:text-sm font-serif italic text-slate-600 tracking-wide mt-1.5 opacity-90">
        Stop Surviving Deadlines. Start Owning Them.
      </p>
    </div>
  );
}
