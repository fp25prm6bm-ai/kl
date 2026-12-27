import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Card, Pill} from '../components/UI';
import {ScissorsIcon} from '../components/Icons';
import {BRAND, COLORS, FONT, glow} from '../theme';
import {ease, pop} from '../anim';

const S = 768;
const T = {book: 796 - S, title: 810 - S, steps: 858 - S, beginners: 894 - S, cta: 936 - S};

export const Reveal: React.FC<{len: number}> = ({len}) => {
  const f = useCurrentFrame();
  const burst = ease(f, 0, 30);
  const book = pop(f, T.book, 12);
  const float = Math.sin(f / 22) * 8;
  const titleOn = ease(f, T.title, 10);
  const cta = pop(f, T.cta);
  const pulse = 0.6 + 0.4 * Math.sin((f - T.cta) / 7);
  const words = BRAND.productName.split(' ');
  const zoom = interpolate(f, [0, len], [1.04, 1]);

  return (
    <AbsoluteFill style={{transform: `scale(${zoom})`}}>
      {/* light rays behind the guide */}
      <div style={{position: 'absolute', left: 540, top: 820, opacity: burst * 0.9, transform: `rotate(${f * 0.25}deg)`}}>
        {new Array(36).fill(0).map((_, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: 0,
              top: -2,
              width: i % 3 === 0 ? 560 : 430,
              height: 4,
              transformOrigin: '0 50%',
              transform: `rotate(${i * 10}deg) translateX(${330 + 20 * Math.sin(f / 15 + i)}px)`,
              background: `linear-gradient(90deg, rgba(59,167,255,0.7), rgba(59,167,255,0))`,
              borderRadius: 2,
            }}
          />
        ))}
      </div>
      <div style={{position: 'absolute', left: 340, top: 620, width: 400, height: 400, borderRadius: '50%', background: 'rgba(59,167,255,0.25)', filter: 'blur(80px)', opacity: burst}} />

      {/* the guide */}
      <div style={{transform: `translateY(${float}px)`}}>
        <Card x={540} y={820} w={520} h={700} active radius={34} scale={0.6 + 0.4 * book} opacity={Math.min(1, book * 1.5)}>
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 26, background: 'rgba(59,167,255,0.25)', borderRight: `2px solid ${COLORS.blue}`}} />
          <div style={{position: 'absolute', left: 70, top: 60}}>
            <Pill text="BEGINNER'S GUIDE" x={140} y={20} size={20} />
          </div>
          <div style={{position: 'absolute', left: 70, right: 40, top: 150, fontFamily: FONT, fontWeight: 800, fontSize: 70, lineHeight: 1.05, letterSpacing: 1}}>
            {words.map((w, i) => (
              <div
                key={i}
                style={{
                  color: i === words.length - 1 ? COLORS.blue : COLORS.white,
                  textShadow: i === words.length - 1 ? `0 0 22px rgba(59,167,255,0.7)` : 'none',
                  opacity: interpolate(titleOn, [i * 0.2, i * 0.2 + 0.4], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
                }}
              >
                {w}
              </div>
            ))}
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{position: 'absolute', left: 70, top: 470 + i * 34, width: [360, 300, 220][i] * ease(f, T.title + 8 + i * 4, 12), height: 8, borderRadius: 4, background: 'rgba(242,245,248,0.3)'}} />
          ))}
          <ScissorsIcon size={74} color={COLORS.blue} style={{position: 'absolute', right: 46, bottom: 40, filter: `drop-shadow(0 0 10px ${COLORS.blue})`, opacity: titleOn}} />
        </Card>
      </div>

      <Pill text="STEP-BY-STEP" x={310} y={1290} size={28} scale={pop(f, T.steps)} opacity={Math.min(1, pop(f, T.steps) * 1.5)} />
      <Pill text="NO CAMERA NEEDED" x={745} y={1290} size={28} scale={pop(f, T.beginners)} opacity={Math.min(1, pop(f, T.beginners) * 1.5)} />

      {/* call to action */}
      <div
        style={{
          position: 'absolute',
          left: 540 - 330,
          top: 1390,
          width: 660,
          height: 124,
          borderRadius: 62,
          background: COLORS.white,
          color: COLORS.bg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 44,
          letterSpacing: 2,
          boxShadow: `0 0 ${30 + 30 * pulse}px rgba(59,167,255,${0.5 + 0.3 * pulse}), ${glow(COLORS.blue, 0.4)}`,
          opacity: Math.min(1, cta * 1.4),
          transform: `scale(${0.8 + 0.2 * cta})`,
        }}
      >
        {BRAND.cta}
        <span style={{color: COLORS.blue}}>· {BRAND.price}</span>
      </div>
      <div style={{position: 'absolute', top: 1545, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 26, letterSpacing: 6, color: COLORS.grey, opacity: ease(f, T.cta + 10, 12)}}>
        INSTANT DOWNLOAD
      </div>
    </AbsoluteFill>
  );
};
