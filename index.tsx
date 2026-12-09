import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {ReboReveal} from './ReboReveal';

const Root: React.FC = () => {
  return (
    <Composition
      id="ReboReveal"
      component={ReboReveal}
      durationInFrames={240}
      fps={30}
      width={1080}
      height={1920}
    />
  );
};

registerRoot(Root);
