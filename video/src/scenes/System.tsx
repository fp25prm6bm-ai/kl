import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Card, Mark, Label} from '../components/UI';
import {COLORS, FONT, glow} from '../theme';
import {ease, pop} from '../anim';

const S = 522;
const T = {hype: 0, fake: 552 - S, system: 588 - S, steps: [630 - S, 666 - S, 696 - S, 726 - S]};
const STEPS = ['FIND A CAMPAIGN', 'CLIP IT', 'POST IT', 'GET PAID'];

export const System: React.FC<{len: number}> = ({len}) => {
  const f = useCurrentFrame();
  const out = ease(f, T.system - 4, 14);
  const hype = pop(f, 2);
  const fake = pop(f, T.fake);
  const sys = pop(f, T.system + 6);
  const done = T.steps.filter((s) => f >= s + 6).length;
  const progress = interpolate(f, T.steps.map((s) => s + 2).concat([T.steps[3] + 14]), [0, 0.25, 0.5, 0.75, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const zoom = interpolate(f, [0, len], [1, 1.04]);

  return (
    <AbsoluteFill style={{transform: `scale(${zoom})`}}>
      {/* the stuff we are NOT */}
      <div style={{opacity: 1 - out, transform: `scale(${1 - 0.15 * out})`}}>
        <Card x={540} y={700} w={760} h={280} opacity={Math.min(1, hype * 1.4)} scale={0.85 + 0.15 * hype} style={{borderStyle: 'dashed'}}>
          <div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14}}>
            <div style={{fontFamily: FONT, fontWeight: 800, fontSize: 60, color: COLORS.grey}}>"GET RICH QUICK!!"</div>
            <Label text="HYPE" style={{color: COLORS.grey}} />
          </div>
        </Card>
        <Mark type="cross" x={540} y={700} size={190} progress={ease(f, 12, 12)} />
        <Card x={540} y={1110} w={760} h={380} opacity={Math.min(1, fake * 1.4)} scale={0.85 + 0.15 * fake} style={{borderStyle: 'dashed'}}>
          <div style={{position: 'absolute', left: 60, right: 60, top: 60, height: 190, display: 'flex', alignItems: 'flex-end', gap: 22}}>
            {[0.2, 0.3, 0.45, 0.7, 1].map((h, i) => (
              <div key={i} style={{flex: 1, height: `${h * 100}%`, borderRadius: 8, border: `3px solid ${COLORS.grey}`}} />
            ))}
          </div>
          <Label text="FAKE INCOME SCREENSHOT" style={{position: 'absolute', bottom: 40, width: '100%', textAlign: 'center', color: COLORS.grey}} />
        </Card>
        <Mark type="cross" x={540} y={1110} size={190} progress={ease(f, T.fake + 12, 12)} />
      </div>

      {/* the clear system */}
      <Card x={540} y={880} w={820} h={720} title="THE SYSTEM" active={done === 4} opacity={Math.min(1, sys * 1.4)} scale={0.85 + 0.15 * sys}>
        {STEPS.map((s, i) => {
          const on = ease(f, T.steps[i], 8);
          const row = pop(f, T.system + 10 + i * 4);
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 60,
                right: 60,
                top: 110 + i * 145,
                height: 120,
                display: 'flex',
                alignItems: 'center',
                gap: 34,
                opacity: Math.min(1, row * 1.3) * (0.4 + 0.6 * on),
                transform: `translateX(${(1 - row) * 40}px) scale(${1 + 0.04 * Math.sin(Math.PI * on)})`,
              }}
            >
              <div
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: '50%',
                  border: `4px solid ${on > 0.5 ? COLORS.blue : COLORS.white}`,
                  background: on > 0.5 ? 'rgba(59,167,255,0.15)' : 'transparent',
                  boxShadow: on > 0.5 ? glow(COLORS.blue, 0.5) : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: FONT,
                  fontWeight: 800,
                  fontSize: 32,
                  color: on > 0.5 ? COLORS.blue : COLORS.white,
                  position: 'relative',
                }}
              >
                {on < 0.5 ? `0${i + 1}` : ''}
                <Mark type="check" x={44} y={44} size={64} progress={ease(f, T.steps[i] + 3, 10)} />
              </div>
              <Label text={s} style={{fontSize: 40, letterSpacing: 4, fontWeight: 800}} />
            </div>
          );
        })}
      </Card>
      {/* progress bar */}
      <div style={{position: 'absolute', left: 130, top: 1330, width: 820, opacity: sys}}>
        <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: FONT, fontWeight: 700, fontSize: 24, letterSpacing: 5, color: COLORS.grey, marginBottom: 14}}>
          <span>PROGRESS</span>
          <span style={{color: progress >= 1 ? COLORS.blue : COLORS.grey}}>{Math.round(progress * 100)}%</span>
        </div>
        <div style={{height: 22, borderRadius: 11, border: `3px solid ${COLORS.white}`, padding: 3}}>
          <div style={{width: `${progress * 100}%`, height: '100%', borderRadius: 8, background: COLORS.blue, boxShadow: glow(COLORS.blue, 0.5)}} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
