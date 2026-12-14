import React from 'react';
import { useCurrentFrame } from 'remotion';
import { glide, Headline, SceneShell, useFrame } from '@wka/style';
import type { ShotProps } from '@wka/style';
import { Wave } from '@wka/film/shots/panel';

export default function S03({ dur }: ShotProps) {
  const frame = useCurrentFrame();
  const { safe } = useFrame();
  return (
    <SceneShell dur={dur} enter="hold" exit="hold">
      <Headline lines={['[剪掉]停顿']} align="center" rect={{ ...safe, y: safe.y + 65 }} at={3} />
      <Wave zoom={1.1 + 0.12 * glide(frame, 0, 27)} selection={1 - glide(frame, 64, 11)} label={1 - glide(frame, 16, 12)} cut={glide(frame, 34, 41)} pulse={glide(frame, 70, 5)} />
    </SceneShell>
  );
}
