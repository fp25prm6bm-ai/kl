import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame, Easing} from 'remotion';
import {Card, Pill} from '../components/UI';
import {EyeIcon} from '../components/Icons';
import {COLORS, FONT} from '../theme';
import {pop} from '../anim';

const S = 444;
const T = {paid: 480 - S};

export const Paid: React.FC<{len: number}> = ({len}) => {
  const f = useCurrentFrame();
  const card = pop(f, 0);
  const views = Math.round(
    interpolate(f, [4, T.paid + 10], [0, 248913], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)})
  );
  const zoom = interpolate(f, [0, len], [1, 1.05]);
  return (
    <AbsoluteFill style={{transform: `scale(${zoom})`}}>
      <Card x={540} y={880} w={420} h={746} active radius={44} scale={0.8 + 0.2 * card} opacity={Math.min(1, card * 1.4)}>
        <EyeIcon size={120} color={COLORS.blue} style={{position: 'absolute', left: 150, top: 200, filter: `drop-shadow(0 0 12px ${COLORS.blue})`}} />
        <div style={{position: 'absolute', top: 360, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 66, color: COLORS.white, fontVariantNumeric: 'tabular-nums'}}>
          {views.toLocaleString('en-US')}
        </div>
        <div style={{position: 'absolute', top: 450, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 26, letterSpacing: 8, color: COLORS.grey}}>
          VIEWS
        </div>
      </Card>
      <Pill text="PAID PER VIEW" x={540} y={1360} variant="blue" size={34} scale={pop(f, T.paid)} opacity={Math.min(1, pop(f, T.paid) * 1.5)} />
      {/* rising "+$" sparks */}
      {new Array(10).fill(0).map((_, i) => {
        const start = T.paid + i * 4;
        const t = f - start;
        if (t < 0) return null;
        const side = i % 2 === 0 ? 170 : 800; // rise beside the phone, not over the counter
        const x = side + random(`px${i}`) * 110;
        const y = 1150 - t * 9;
        const o = interpolate(t, [0, 6, 30, 40], [0, 1, 1, 0], {extrapolateRight: 'clamp'});
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, fontFamily: FONT, fontWeight: 800, fontSize: 40, color: COLORS.blue, opacity: o, textShadow: `0 0 14px ${COLORS.blue}`}}>
            +$
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
