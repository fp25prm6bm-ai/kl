import React from 'react';
import {COLORS, glow} from '../theme';

type Tone = 'white' | 'grey' | 'dim' | 'blue';

const toneColor = (t: Tone) =>
  t === 'blue' ? COLORS.blue : t === 'grey' ? COLORS.grey : t === 'dim' ? COLORS.dim : COLORS.white;

/** Simple icon person standing on a thin floor line. (x, y) is the floor point under its feet. */
export const Figure: React.FC<{
  x: number;
  y: number;
  size?: number;
  tone?: Tone;
  color?: string;
  glowAmount?: number;
  scale?: number;
  opacity?: number;
  floor?: boolean;
}> = ({x, y, size = 200, tone = 'white', color, glowAmount, scale = 1, opacity = 1, floor = true}) => {
  const c = color ?? toneColor(tone);
  const g = glowAmount ?? (tone === 'blue' ? 1 : tone === 'white' ? 0.35 : 0);
  const head = size * 0.36;
  const bodyW = size * 0.62;
  const bodyH = size * 0.5;
  const shadow = g > 0 ? (tone === 'blue' || color ? glow(c, g) : `0 0 ${24 * g}px rgba(255,255,255,0.6)`) : 'none';
  return (
    <div
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size,
        width: size,
        height: size,
        opacity,
        transform: `scale(${scale})`,
        transformOrigin: '50% 100%',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: (size - head) / 2,
          top: 0,
          width: head,
          height: head,
          borderRadius: '50%',
          background: c,
          boxShadow: shadow,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: (size - bodyW) / 2,
          bottom: 0,
          width: bodyW,
          height: bodyH,
          borderRadius: `${bodyW / 2}px ${bodyW / 2}px ${size * 0.04}px ${size * 0.04}px`,
          background: c,
          boxShadow: shadow,
        }}
      />
      {floor && (
        <div
          style={{
            position: 'absolute',
            left: -size * 0.35,
            right: -size * 0.35,
            bottom: -3,
            height: 3,
            borderRadius: 2,
            background: `linear-gradient(90deg, rgba(0,0,0,0), ${tone === 'blue' ? COLORS.blue : COLORS.line}, rgba(0,0,0,0))`,
          }}
        />
      )}
    </div>
  );
};
