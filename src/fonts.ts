import {loadFont} from '@remotion/google-fonts/Cairo';

// Cairo is loaded once for the whole project. @remotion/google-fonts blocks the
// frame until the Arabic glyphs are actually available, which is what keeps a
// bare CI runner from rendering empty boxes instead of letters.
export const {fontFamily} = loadFont('normal', {
  weights: ['700', '900'],
  subsets: ['arabic'],
});
