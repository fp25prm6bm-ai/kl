import React from 'react';
import {AbsoluteFill, interpolate, interpolateColors, useCurrentFrame} from 'remotion';
import {Figure} from '../components/Figure';
import {Card, Mark, Label} from '../components/UI';
import {CameraIcon, FaceIcon, UsersIcon} from '../components/Icons';
import {COLORS, FONT} from '../theme';
import {ease, pop} from '../anim';

// Global frame times from timeline.json (scene starts at 0)
const T = {money: 36, think: 78, camera: 108, face: 138, followers: 162, dont: 198};

const ROWS = [
  {Icon: CameraIcon, text: 'A CAMERA', at: T.camera},
  {Icon: FaceIcon, text: 'YOUR FACE', at: T.face},
  {Icon: UsersIcon, text: '10K FOLLOWERS', at: T.followers},
];

export const Crowd: React.FC<{len: number}> = ({len}) => {
  const f = useCurrentFrame();
  const zoom = interpolate(f, [0, len], [1, 1.06]);
  const dont = ease(f, T.dont, 14);
  const card = pop(f, T.think);
  const xs = [150, 345, 540, 735, 930];
  return (
    <AbsoluteFill style={{transform: `scale(${zoom})`}}>
      {/* the crowd */}
      {xs.map((x, i) => {
        const p = pop(f, 4 + i * 5);
        const hero = i === 2;
        const color = hero
          ? interpolateColors(dont, [0, 1], [COLORS.white, COLORS.blue])
          : interpolateColors(dont, [0, 1], [COLORS.white, COLORS.dim]);
        return (
          <Figure
            key={i}
            x={x}
            y={1470}
            size={hero ? 190 : 165}
            color={color}
            glowAmount={hero ? 0.3 + dont : 0.3 * (1 - dont)}
            scale={p * (hero ? 1 + 0.12 * dont : 1)}
          />
        );
      })}
      {/* "$" bubbles while everyone wants to make money */}
      {xs.map((x, i) => {
        const p = pop(f, T.money + i * 4);
        const out = 1 - ease(f, T.think - 6, 10);
        return (
          <div
            key={`m${i}`}
            style={{
              position: 'absolute',
              left: x - 34,
              top: 1180 - 20 * p,
              width: 68,
              height: 68,
              borderRadius: '50%',
              border: `3px solid ${COLORS.white}`,
              color: COLORS.white,
              fontFamily: FONT,
              fontWeight: 800,
              fontSize: 36,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: p * out,
              transform: `scale(${p})`,
            }}
          >
            $
          </div>
        );
      })}
      {/* what you think you need */}
      <Card x={540} y={820} w={800} h={560} title="WHAT YOU THINK YOU NEED" opacity={Math.min(1, card * 1.3)} scale={0.85 + 0.15 * card}>
        {ROWS.map((r, i) => {
          const p = pop(f, r.at);
          const crossed = ease(f, T.dont + i * 6, 12);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 70,
                right: 70,
                top: 120 + i * 140,
                height: 110,
                display: 'flex',
                alignItems: 'center',
                gap: 36,
                opacity: Math.min(1, p * 1.3) * (1 - 0.55 * crossed),
                transform: `translateX(${(1 - p) * -40}px)`,
                borderBottom: i < 2 ? `2px solid rgba(242,245,248,0.15)` : 'none',
              }}
            >
              <r.Icon size={78} />
              <Label text={r.text} style={{fontSize: 36, letterSpacing: 4}} />
            </div>
          );
        })}
        {ROWS.map((r, i) => (
          <Mark key={`x${i}`} type="cross" x={690} y={175 + i * 140} size={86} progress={ease(f, T.dont + i * 6, 12)} />
        ))}
      </Card>
    </AbsoluteFill>
  );
};
