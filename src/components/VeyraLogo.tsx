import React, { useId } from 'react';

interface VeyraLogoProps {
  variant?: 'transparent' | 'solid';
  className?: string;
  alt?: string;
}

export const VeyraLogo: React.FC<VeyraLogoProps> = ({
  variant = 'transparent',
  className = 'w-9 h-9',
  alt = 'VEYRA Browser Logo',
}) => {
  const uid = useId().replace(/:/g, '');
  const cyanId = `veyra-neonCyan-${uid}`;
  const shadeId = `veyra-innerShade-${uid}`;
  const glowId = `veyra-glow-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width="512"
      height="512"
      className={className}
      role="img"
      aria-label={alt}
    >
      <defs>
        <linearGradient id={cyanId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38E8FF" />
          <stop offset="50%" stopColor="#00B4FF" />
          <stop offset="100%" stopColor="#0077E6" />
        </linearGradient>

        <linearGradient id={shadeId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0066CC" />
          <stop offset="100%" stopColor="#0099FF" />
        </linearGradient>

        <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {variant === 'solid' && <rect width="512" height="512" fill="#000000" />}

      <g filter={`url(#${glowId})`} stroke="#70F3FF" strokeWidth="2.5" strokeLinejoin="round">
        <path
          d="M 105 148 L 415 148 L 265 395 L 180 255 L 122 238 L 195 238 L 182 218 L 96 192 L 222 192 L 265 295 L 352 182 L 210 182 Z"
          fill={`url(#${cyanId})`}
        />
        <polygon
          points="210,182 352,182 336,195 224,195"
          fill={`url(#${shadeId})`}
          stroke="none"
          opacity="0.7"
        />
      </g>
    </svg>
  );
};
