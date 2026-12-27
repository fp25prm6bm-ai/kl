import React from 'react';
import {Composition} from 'remotion';
import {Video} from './Video';
import timeline from './timeline.json';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="ClippingPromo"
    component={Video}
    durationInFrames={timeline.durationInFrames}
    fps={timeline.fps}
    width={1080}
    height={1920}
  />
);
