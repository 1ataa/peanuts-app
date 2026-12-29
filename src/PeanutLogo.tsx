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
          fill={monochrome ? 'currentColor' : '#ECFDF5'}
          stroke={monochrome ? 'currentColor' : '#FFFFFF'}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {!monochrome && (
          <>
            {/* Subtle Shell Inner Highlight */}
            <path
              d="M 22 8 C 28 8 32.5 11.5 32.5 16.5 C 32.5 19.5 30.5 21.2 29 22.5"
              stroke="#059669"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeOpacity="0.28"
            />
            {/* Top Pod Texture Lines */}
            <path
              d="M 19 13 C 22 14.5 26 14.5 29 13"
              stroke="#059669"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeOpacity="0.35"
            />
            <path
              d="M 18 18 C 21.5 19.8 26.5 19.8 30 18"
              stroke="#059669"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeOpacity="0.35"
            />
            {/* Center Waist Line */}
            <path
              d="M 20.5 24 C 22.5 24.8 25.5 24.8 27.5 24"
              stroke="#059669"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeOpacity="0.35"
            />
            {/* Lower Pod Texture Lines */}
            <path
              d="M 17.5 30 C 21.5 32.2 26.5 32.2 30.5 30"
              stroke="#059669"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeOpacity="0.35"
            />
            <path
              d="M 19 35 C 22 36.8 26 36.8 29 35"
              stroke="#059669"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeOpacity="0.35"
            />
          </>
        )}
      </g>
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
      box: 'w-9 h-9 rounded-xl',
      icon: 'w-5 h-5'
    },
    md: {
      box: 'w-11 h-11 rounded-2xl',
      icon: 'w-6 h-6'
    },
    lg: {
      box: 'w-14 h-14 rounded-2xl',
      icon: 'w-8 h-8'
    }
  }[size];

  return (
    <div
      className={`${sizeStyles.box} bg-emerald-600 flex items-center justify-center border border-emerald-700/10 shrink-0 ${className}`}
    >
      <PeanutIcon className={sizeStyles.icon} />
    </div>
  );
}
