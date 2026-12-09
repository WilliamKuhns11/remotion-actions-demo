import React from 'react';
import {Composition, registerRoot} from 'remotion';
import specs from './specs/index.json';
import {PALETTES, Spec} from './src/spec';
import {TEMPLATES} from './src/templates';
import {PRINT_TEMPLATES} from './src/print';

const COMPONENTS = {
  'brand-reveal': TEMPLATES.BrandReveal,
  'feature-line': TEMPLATES.FeatureLine,
  'chat-bubble': TEMPLATES.ChatBubble,
  'stat-card': TEMPLATES.StatCard,
  'print-poster': PRINT_TEMPLATES.PrintPoster,
  'print-ticket': PRINT_TEMPLATES.PrintTicket,
};

const list = specs as Spec[];

const Root: React.FC = () => (
  <>
    {list.map((spec) => {
      const Component = COMPONENTS[spec.template];
      return (
        <Composition
          key={spec.id}
          id={spec.id}
          component={Component}
          width={1080}
          height={1920}
          fps={spec.fps}
          durationInFrames={Math.round(spec.seconds * spec.fps)}
          defaultProps={{spec, palette: PALETTES[spec.palette]}}
        />
      );
    })}
  </>
);

registerRoot(Root);
