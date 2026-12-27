import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import timeline from '../timeline.json';
import {COLORS, FONT} from '../theme';
import {pop} from '../anim';

const renderWords = (text: string) =>
  text.split(/(\*[^*]+\*)/g).filter(Boolean).map((part, i) => {
    const hi = part.startsWith('*') && part.endsWith('*');
    const t = hi ? part.slice(1, -1) : part;
    return (
      <span
        key={i}
        style={
          hi
            ? {color: COLORS.blue, textShadow: `0 0 18px rgba(59,167,255,0.55)`}
            : {color: COLORS.white}
        }
      >
        {t}
      </span>
    );
  });

export const Caption: React.FC = () => {
  const frame = useCurrentFrame();
  const caps = timeline.captions;
  let idx = -1;
  for (let i = 0; i < caps.length; i++) if (frame >= caps[i].at) idx = i;
  if (idx < 0) return null;
  const cap = caps[idx];
  const p = pop(frame, cap.at, 16);
  const end = timeline.durationInFrames;
  const fadeOut = interpolate(frame, [end - 14, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div
      style={{
        position: 'absolute',
        top: 250,
        left: 60,
        right: 60,
        textAlign: 'center',
        fontFamily: FONT,
        fontWeight: 800,
        fontSize: 64,
        letterSpacing: 1,
        lineHeight: 1.15,
        opacity: Math.min(1, p * 1.4) * fadeOut,
        transform: `translateY(${(1 - p) * 18}px) scale(${0.92 + 0.08 * p})`,
      }}
    >
      {renderWords(cap.text)}
    </div>
  );
};
