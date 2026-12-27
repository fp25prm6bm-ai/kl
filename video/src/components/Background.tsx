import React from 'react';
import {AbsoluteFill, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {COLORS} from '../theme';

const DUST = new Array(140).fill(0).map((_, i) => ({
  x: random(`dx${i}`),
  y: random(`dy${i}`),
  r: 1 + random(`dr${i}`) * 2.2,
  speed: 0.15 + random(`ds${i}`) * 0.5,
  drift: (random(`dd${i}`) - 0.5) * 0.4,
  phase: random(`dp${i}`) * Math.PI * 2,
  alpha: 0.15 + random(`da${i}`) * 0.45,
}));

const BOKEH = new Array(12).fill(0).map((_, i) => ({
  x: random(`bx${i}`),
  y: random(`by${i}`),
  size: 90 + random(`bs${i}`) * 180,
  speed: 0.05 + random(`bv${i}`) * 0.12,
  alpha: 0.025 + random(`ba${i}`) * 0.05,
}));

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: COLORS.bg, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, rgba(40,70,110,0.18) 0%, rgba(5,7,10,0) 60%)',
        }}
      />
      {BOKEH.map((b, i) => {
        const y = ((b.y * height - frame * b.speed * 4) % height + height) % height;
        return (
          <div
            key={`b${i}`}
            style={{
              position: 'absolute',
              left: b.x * width - b.size / 2,
              top: y - b.size / 2,
              width: b.size,
              height: b.size,
              borderRadius: '50%',
              background: `rgba(200,220,255,${b.alpha})`,
              filter: 'blur(28px)',
            }}
          />
        );
      })}
      {DUST.map((d, i) => {
        const y = ((d.y * height - frame * d.speed * 2) % height + height) % height;
        const x = d.x * width + Math.sin(frame / 40 + d.phase) * 12 + frame * d.drift;
        const twinkle = 0.6 + 0.4 * Math.sin(frame / 18 + d.phase);
        return (
          <div
            key={`d${i}`}
            style={{
              position: 'absolute',
              left: ((x % width) + width) % width,
              top: y,
              width: d.r,
              height: d.r,
              borderRadius: '50%',
              background: COLORS.white,
              opacity: d.alpha * twinkle,
            }}
          />
        );
      })}
      {/* subtle vignette */}
      <AbsoluteFill
        style={{background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.7) 100%)'}}
      />
    </AbsoluteFill>
  );
};
