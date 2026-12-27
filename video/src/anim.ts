import {interpolate, spring, Easing} from 'remotion';

export const FPS = 30;

/** 0 -> 1 springy "pop" that starts at frame `at` */
export const pop = (frame: number, at: number, damping = 14) =>
  spring({frame: frame - at, fps: FPS, config: {damping, stiffness: 170, mass: 0.7}});

/** Smooth 0 -> 1 over `dur` frames starting at `at` */
export const ease = (frame: number, at: number, dur = 15) =>
  interpolate(frame, [at, at + dur], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

/** Fade in at the start and out at the end of a scene of length `len` */
export const sceneFade = (frame: number, len: number, inDur = 10, outDur = 10) =>
  Math.min(
    interpolate(frame, [0, inDur], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
    interpolate(frame, [len - outDur, len], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})
  );
