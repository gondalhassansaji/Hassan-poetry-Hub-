import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, className = '' }) => {
  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap ${className}`}>
      <svg
        width={compact ? 28 : 34}
        height={compact ? 28 : 34}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        {/* Open poetry book */}
        <path
          d="M32 48 C25 43 17 42 10 44 L10 24 C17 22 25 23 32 28"
          stroke="#D4AF37"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M32 48 C39 43 47 42 54 44 L54 24 C47 22 39 23 32 28"
          stroke="#D4AF37"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line x1="32" y1="28" x2="32" y2="48" stroke="#D4AF37" strokeWidth="2.2" strokeLinecap="round" />
        {/* Golden quill */}
        <path
          d="M44 10 C36 16 29 25 26 37 L24 43 L30 40 C40 34 46 24 48 12 C48 10 46 8 44 10 Z"
          fill="#D4AF37"
        />
        <path
          d="M26 37 C32 29 38 21 44 13"
          stroke="#0A0A0B"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Four-point stars */}
        <path d="M18 11 L19.2 14.5 L22.5 15.5 L19.2 16.5 L18 20 L16.8 16.5 L13.5 15.5 L16.8 14.5 Z" fill="#E6C65B" />
        <path d="M31 6 L31.8 8.4 L34 9 L31.8 9.6 L31 12 L30.2 9.6 L28 9 L30.2 8.4 Z" fill="#E6C65B" />
        <path d="M52 17 L52.7 19 L54.6 19.6 L52.7 20.2 L52 22.2 L51.3 20.2 L49.4 19.6 L51.3 19 Z" fill="#E6C65B" />
      </svg>
      <span className="text-base sm:text-lg font-bold tracking-tight text-[#161410] dark:text-[#F5F2EB] whitespace-nowrap">
        حسن پوئٹری ہب
      </span>
    </span>
  );
};
