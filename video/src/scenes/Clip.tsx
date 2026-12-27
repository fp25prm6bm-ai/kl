import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Figure} from '../components/Figure';
import {Card, Pill} from '../components/UI';
import {PlayIcon, ScissorsIcon} from '../components/Icons';
import {COLORS, FONT, glow} from '../theme';
import {ease, pop} from '../anim';

const S = 240; // scene start (global frame)
const T = {called: 282 - S, long: 324 - S, cut: 360 - S, post: 400 - S};
const SEGMENTS = [
  [0.1, 0.22],
  [0.44, 0.56],
  [0.74, 0.86],
];
const PLATFORMS = ['SHORTS', 'REELS', 'TIKTOK'];
const TRACK = {x: 90, y: 1090, w: 900};

export const Clip: React.FC<{len: number}> = ({len}) => {
  const f = useCurrentFrame();
  const intro = pop(f, 2);
  const introOut = ease(f, T.long - 6, 14);
  const video = pop(f, T.long);
  const head = interpolate(f, [T.cut, T.cut + 36], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const videoOut = ease(f, T.post, 16);
  const zoom = interpolate(f, [0, len], [1, 1.04]);

  return (
    <AbsoluteFill style={{transform: `scale(${zoom})`}}>
      {/* intro: the hero + CLIPPING label */}
      <div style={{opacity: 1 - introOut, transform: `translateY(${-introOut * 80}px)`}}>
        <Figure x={540} y={1380} size={240} tone="blue" scale={intro} />
        <Pill text="CLIPPING" x={540} y={980} variant="blue" size={48} scale={pop(f, T.called)} opacity={Math.min(1, pop(f, T.called) * 1.5)} />
      </div>

      {/* long video + timeline */}
      <div style={{opacity: Math.min(1, video * 1.4) * (1 - videoOut), transform: `translateY(${(1 - video) * 60 - videoOut * 120}px) scale(${1 - videoOut * 0.12})`}}>
        <Card x={540} y={790} w={900} h={506}>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(135deg, rgba(59,167,255,0.08), rgba(0,0,0,0) 60%)'}} />
          <PlayIcon size={130} style={{position: 'absolute', left: 385, top: 188}} />
          <div style={{position: 'absolute', left: 30, top: 26}}>
            <Pill text="LONG VIDEO" x={110} y={22} size={22} />
          </div>
          <div style={{position: 'absolute', right: 34, bottom: 24, fontFamily: FONT, fontWeight: 700, fontSize: 26, color: COLORS.grey, letterSpacing: 3}}>
            2:14:08
          </div>
        </Card>
        {/* track */}
        <div style={{position: 'absolute', left: TRACK.x, top: TRACK.y, width: TRACK.w * ease(f, T.long + 4, 20), height: 16, borderRadius: 8, background: 'rgba(242,245,248,0.25)'}} />
        {SEGMENTS.map(([a, b], i) => {
          const lit = interpolate(head, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          const sc = pop(f, T.cut + Math.round(b * 36));
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  position: 'absolute',
                  left: TRACK.x + a * TRACK.w,
                  top: TRACK.y - 4,
                  width: (b - a) * TRACK.w * lit,
                  height: 24,
                  borderRadius: 8,
                  background: COLORS.blue,
                  boxShadow: glow(COLORS.blue, 0.6),
                }}
              />
              <ScissorsIcon
                size={70}
                color={COLORS.blue}
                style={{position: 'absolute', left: TRACK.x + ((a + b) / 2) * TRACK.w - 35, top: TRACK.y + 40, opacity: sc, transform: `scale(${sc})`, filter: `drop-shadow(0 0 10px ${COLORS.blue})`}}
              />
            </React.Fragment>
          );
        })}
        {head > 0 && head < 1 && (
          <div style={{position: 'absolute', left: TRACK.x + head * TRACK.w - 3, top: TRACK.y - 22, width: 6, height: 60, borderRadius: 3, background: COLORS.white, boxShadow: '0 0 12px white'}} />
        )}
      </div>

      {/* three short clips fly out */}
      {SEGMENTS.map(([a, b], i) => {
        const p = pop(f, T.post + 4 + i * 5, 15);
        const sx = TRACK.x + ((a + b) / 2) * TRACK.w;
        const tx = 220 + i * 320;
        const x = sx + (tx - sx) * p;
        const y = TRACK.y + (1240 - TRACK.y) * p;
        return (
          <React.Fragment key={`c${i}`}>
            <Card x={x} y={y} w={230} h={410} active radius={30} scale={0.3 + 0.7 * p} opacity={p > 0.01 ? 1 : 0}>
              <PlayIcon size={80} color={COLORS.blue} style={{position: 'absolute', left: 72, top: 150}} />
              <div style={{position: 'absolute', bottom: 40, left: 30, right: 30, height: 8, borderRadius: 4, background: 'rgba(242,245,248,0.3)'}} />
              <div style={{position: 'absolute', bottom: 64, left: 30, width: 110, height: 8, borderRadius: 4, background: 'rgba(242,245,248,0.3)'}} />
              <div style={{position: 'absolute', top: 24, width: '100%', textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 20, letterSpacing: 4, color: COLORS.grey}}>
                CLIP 0{i + 1}
              </div>
            </Card>
            <Pill text={PLATFORMS[i]} x={tx} y={1500} size={24} scale={pop(f, T.post + 14 + i * 5)} opacity={pop(f, T.post + 14 + i * 5)} />
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
