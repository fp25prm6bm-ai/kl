import React from 'react';
import {AbsoluteFill, Html5Audio, Sequence, staticFile, useCurrentFrame, interpolate} from 'remotion';
import timeline from './timeline.json';
import {Background} from './components/Background';
import {Caption} from './components/Caption';
import {Crowd} from './scenes/Crowd';
import {Clip} from './scenes/Clip';
import {Paid} from './scenes/Paid';
import {System} from './scenes/System';
import {Reveal} from './scenes/Reveal';
import {sceneFade} from './anim';

const SCENES: Record<string, React.FC<{len: number}>> = {crowd: Crowd, clip: Clip, paid: Paid, system: System, reveal: Reveal};

const Faded: React.FC<{len: number; first: boolean; last: boolean; children: React.ReactNode}> = ({len, first, last, children}) => {
  const f = useCurrentFrame();
  const o = sceneFade(f, len, first ? 1 : 10, last ? 1 : 10);
  return <AbsoluteFill style={{opacity: o}}>{children}</AbsoluteFill>;
};

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const end = timeline.durationInFrames;
  const master = interpolate(frame, [end - 14, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const entries = Object.entries(timeline.scenes);
  return (
    <AbsoluteFill>
      <Background />
      <AbsoluteFill style={{opacity: master}}>
        {entries.map(([key, s], i) => {
          const Scene = SCENES[key];
          const len = s.to - s.from;
          return (
            <Sequence key={key} from={s.from} durationInFrames={len} name={key}>
              <Faded len={len} first={i === 0} last={i === entries.length - 1}>
                <Scene len={len} />
              </Faded>
            </Sequence>
          );
        })}
      </AbsoluteFill>
      <Caption />
      <Html5Audio src={staticFile('audio/soundtrack.wav')} />
    </AbsoluteFill>
  );
};
