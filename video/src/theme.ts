import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

// Inter font, bundled locally in public/fonts (SIL Open Font License)
const fontFamily = 'Inter';
for (const weight of ['500', '700', '800']) {
  loadFont({family: fontFamily, url: staticFile(`fonts/inter-latin-${weight}-normal.woff2`), weight});
}

// ---- Edit these to rebrand the whole video ----
export const BRAND = {
  productName: 'THE CLIPPING BLUEPRINT',
  price: '$37',
  cta: 'GET THE GUIDE',
};

export const COLORS = {
  bg: '#05070A',
  white: '#F2F5F8',
  grey: '#8A929C',
  dim: '#3A4048',
  line: 'rgba(242,245,248,0.55)',
  blue: '#3BA7FF',
  blueSoft: 'rgba(59,167,255,0.35)',
  red: '#FF5A6E',
};

export const FONT = fontFamily;

export const glow = (color = COLORS.blue, strength = 1) =>
  `0 0 ${12 * strength}px ${color}, 0 0 ${32 * strength}px ${color}, 0 0 ${64 * strength}px rgba(59,167,255,0.35)`;
