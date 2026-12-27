import React from 'react';
import {COLORS, FONT, glow} from '../theme';

export const Pill: React.FC<{
  text: string;
  x: number;
  y: number;
  variant?: 'outline' | 'solid' | 'blue';
  size?: number;
  opacity?: number;
  scale?: number;
}> = ({text, x, y, variant = 'outline', size = 26, opacity = 1, scale = 1}) => {
  const solid = variant === 'solid';
  const blue = variant === 'blue';
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${scale})`,
        opacity,
        padding: `${size * 0.35}px ${size * 0.9}px`,
        borderRadius: 999,
        border: `3px solid ${blue ? COLORS.blue : COLORS.white}`,
        background: solid ? COLORS.white : blue ? 'rgba(59,167,255,0.12)' : 'rgba(5,7,10,0.6)',
        color: solid ? COLORS.bg : blue ? COLORS.blue : COLORS.white,
        boxShadow: blue ? glow(COLORS.blue, 0.6) : 'none',
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: size * 0.12,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </div>
  );
};

export const Card: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  title?: string;
  active?: boolean;
  opacity?: number;
  scale?: number;
  radius?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({x, y, w, h, title, active, opacity = 1, scale = 1, radius = 28, children, style}) => (
  <div
    style={{
      position: 'absolute',
      left: x - w / 2,
      top: y - h / 2,
      width: w,
      height: h,
      borderRadius: radius,
      border: `3px solid ${active ? COLORS.blue : COLORS.white}`,
      background: 'rgba(8,12,18,0.82)',
      boxShadow: active ? glow(COLORS.blue, 0.7) : '0 0 24px rgba(255,255,255,0.12)',
      opacity,
      transform: `scale(${scale})`,
      fontFamily: FONT,
      color: COLORS.white,
      overflow: 'hidden',
      ...style,
    }}
  >
    {title && (
      <div
        style={{
          position: 'absolute',
          top: 26,
          width: '100%',
          textAlign: 'center',
          fontWeight: 700,
          fontSize: 24,
          letterSpacing: 6,
          color: COLORS.white,
        }}
      >
        {title}
      </div>
    )}
    {children}
  </div>
);

/** A ✓ or ✕ that draws itself. progress 0..1 */
export const Mark: React.FC<{
  type: 'check' | 'cross';
  x: number;
  y: number;
  size?: number;
  progress: number;
  color?: string;
}> = ({type, x, y, size = 80, progress, color = COLORS.blue}) => {
  const len = 140;
  const p = Math.max(0, Math.min(1, progress));
  const paths = type === 'check' ? ['M18 52 L42 76 L84 26'] : ['M22 22 L78 78', 'M78 22 L22 78'];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        overflow: 'visible',
        filter: `drop-shadow(0 0 8px ${color}) drop-shadow(0 0 18px ${color})`,
        opacity: p > 0 ? 1 : 0,
        transform: `scale(${0.7 + 0.3 * Math.min(1, p * 1.5)})`,
      }}
    >
      {paths.map((d, i) => {
        const local = Math.max(0, Math.min(1, p * paths.length - i));
        return (
          <path
            key={i}
            d={d}
            stroke={color}
            strokeWidth={11}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            strokeDasharray={len}
            strokeDashoffset={len * (1 - local)}
          />
        );
      })}
    </svg>
  );
};

/** A small label in letter-spaced caps */
export const Label: React.FC<{text: string; style?: React.CSSProperties}> = ({text, style}) => (
  <div style={{fontFamily: FONT, fontWeight: 700, fontSize: 24, letterSpacing: 5, color: COLORS.white, ...style}}>
    {text}
  </div>
);
