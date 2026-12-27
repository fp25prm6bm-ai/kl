import React from 'react';
import {COLORS} from '../theme';

type P = {size?: number; color?: string; style?: React.CSSProperties};
const base = (size: number, style?: React.CSSProperties) => ({
  width: size,
  height: size,
  viewBox: '0 0 100 100',
  style,
  fill: 'none',
  strokeWidth: 6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export const CameraIcon: React.FC<P> = ({size = 80, color = COLORS.white, style}) => (
  <svg {...base(size, style)} stroke={color}>
    <rect x="10" y="30" width="80" height="54" rx="10" />
    <path d="M34 30 L40 18 H60 L66 30" />
    <circle cx="50" cy="57" r="15" />
  </svg>
);

export const FaceIcon: React.FC<P> = ({size = 80, color = COLORS.white, style}) => (
  <svg {...base(size, style)} stroke={color}>
    <circle cx="50" cy="50" r="38" />
    <circle cx="37" cy="42" r="3" fill={color} />
    <circle cx="63" cy="42" r="3" fill={color} />
    <path d="M34 62 Q50 76 66 62" />
  </svg>
);

export const UsersIcon: React.FC<P> = ({size = 80, color = COLORS.white, style}) => (
  <svg {...base(size, style)} stroke={color}>
    <circle cx="38" cy="36" r="13" />
    <path d="M14 82 Q14 58 38 58 Q62 58 62 82" />
    <circle cx="68" cy="32" r="10" />
    <path d="M66 50 Q88 50 88 74" />
  </svg>
);

export const PlayIcon: React.FC<P> = ({size = 80, color = COLORS.white, style}) => (
  <svg {...base(size, style)} stroke={color}>
    <circle cx="50" cy="50" r="40" />
    <path d="M42 34 L68 50 L42 66 Z" fill={color} />
  </svg>
);

export const EyeIcon: React.FC<P> = ({size = 80, color = COLORS.white, style}) => (
  <svg {...base(size, style)} stroke={color}>
    <path d="M8 50 Q50 10 92 50 Q50 90 8 50 Z" />
    <circle cx="50" cy="50" r="14" />
  </svg>
);

export const ScissorsIcon: React.FC<P> = ({size = 80, color = COLORS.white, style}) => (
  <svg {...base(size, style)} stroke={color}>
    <circle cx="26" cy="74" r="12" />
    <circle cx="74" cy="74" r="12" />
    <path d="M34 66 L72 14" />
    <path d="M66 66 L28 14" />
  </svg>
);
