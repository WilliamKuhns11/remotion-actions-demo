import {loadFont as loadCairo} from '@remotion/google-fonts/Cairo';
import {loadFont as loadAmiri} from '@remotion/google-fonts/Amiri';
import {loadFont as loadLalezar} from '@remotion/google-fonts/Lalezar';

// Cairo is loaded once for the whole project. @remotion/google-fonts blocks the
// frame until the Arabic glyphs are actually available, which is what keeps a
// bare CI runner from rendering empty boxes instead of letters.
export const {fontFamily} = loadCairo('normal', {
  weights: ['700', '900'],
  subsets: ['arabic'],
});

// The print identity needs two more voices: a book serif for body copy and a
// calligraphic ink face for stamps and the brand word.
export const {fontFamily: serifFamily} = loadAmiri('normal', {
  weights: ['400', '700'],
  subsets: ['arabic'],
});

// The brand word and stamps use the serif too. A calligraphic face looked
// broken at small sizes, and broken Arabic is the one thing this must never do.
export const inkFamily = serifFamily;

// The display face for poster lettering. Cairo Black was the obvious choice and
// I dropped it: its hamza-under-alef detaches from the alef at display sizes
// and the word reads as if the hamza were missing («اطلاق»). Lalezar keeps the
// hamza joined and has the weight a poster wants.
export const displayFamily = loadLalezar('normal', {
  weights: ['400'],
  subsets: ['arabic'],
}).fontFamily;
