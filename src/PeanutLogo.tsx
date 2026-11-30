import React from 'react';

export function PeanutIcon({
  className = 'w-6 h-6',
  monochrome = false
}: {
  className?: string;
  monochrome?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <g transform="rotate(-15 24 24)">
        {/* Peanut Shell Body */}
        <path
          d="M 24 5.5 C 31 5.5 35.5 10.5 35.5 17 C 35.5 21 33.2 22.8 31.5 24 C 33.5 25.2 36 27.5 36 32 C 36 38.5 31 42.5 24 42.5 C 17 42.5 12 38.5 12 32 C 12 27.5 14.5 25.2 16.5 24 C 14.8 22.8 12.5 21 12.5 17 C 12.5 10.5 17 5.5 24 5.5 Z"
          fill={monochrome ? 'currentColor' : 'url(#peanut-grad)'}
          stroke={monochrome ? 'currentColor' : '#FFFFFF'}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {!monochrome && (
          <>
            {/* Subtle Shell Inner Highlight */}
            <path
              d="M 22 8 C 28 8 32.5 11.5 32.5 16.5 C 32.5 19.5 30.5 21.2 29 22.5"
              stroke="#FFFFFF"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeOpacity="0.5"
            />
            {/* Top Pod Texture Lines */}
            <path
              d="M 19 13 C 22 14.5 26 14.5 29 13"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 18 18 C 21.5 19.8 26.5 19.8 30 18"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Center Waist Line */}
            <path
              d="M 20.5 24 C 22.5 24.8 25.5 24.8 27.5 24"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
            {/* Lower Pod Texture Lines */}
            <path
              d="M 17.5 30 C 21.5 32.2 26.5 32.2 30.5 30"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M 19 35 C 22 36.8 26 36.8 29 35"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        )}
      </g>
      <defs>
        <linearGradient id="peanut-grad" x1="12" y1="5.5" x2="36" y2="42.5" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFBEB" />
          <stop offset="0.5" stopColor="#FEF3C7" />
          <stop offset="1" stopColor="#FDE68A" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function PeanutLogo({
  size = 'md',
  className = ''
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizeStyles = {
    sm: {
      box: 'w-10 h-10 rounded-2xl shadow-md shadow-orange-500/20',
      icon: 'w-6 h-6'
    },
    md: {
      box: 'w-12 h-12 rounded-2xl shadow-lg shadow-orange-500/25',
      icon: 'w-7 h-7'
    },
    lg: {
      box: 'w-16 h-16 rounded-[24px] shadow-xl shadow-orange-500/30',
      icon: 'w-10 h-10'
    }
  }[size];

  return (
    <div
      className={`${sizeStyles.box} bg-gradient-to-tr from-amber-500 via-orange-500 to-amber-600 flex items-center justify-center border border-amber-400/40 shrink-0 ${className}`}
    >
      <PeanutIcon className={sizeStyles.icon} />
    </div>
  );
}
