import React from 'react';
import { useCurrentFrame } from 'remotion';
import { glide, Headline, SceneShell, useFrame } from '@wka/style';
import type { ShotProps } from '@wka/style';
import { Wave } from '@wka/film/shots/panel';

export default function S04({ dur }: ShotProps) {
  const frame = useCurrentFrame();
  const { safe } = useFrame();
  return (
    <SceneShell dur={dur} enter="hold">
      <Headline lines={['12 秒，变成 [9 秒]']} align="center" rect={{ ...safe, y: safe.y + 65 }} at={3} />
      <Wave zoom={1.22 - 0.22 * glide(frame, 0, 27)} cut={1} pulse={1 - glide(frame, 21, 15)} />
    </SceneShell>
  );
}
