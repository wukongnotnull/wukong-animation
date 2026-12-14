import React from 'react';
import { useCurrentFrame } from 'remotion';
import { glide, Headline, SceneShell, useFrame } from '@wka/style';
import type { ShotProps } from '@wka/style';
import { Wave } from '@wka/film/shots/panel';

export default function S02({ dur }: ShotProps) {
  const frame = useCurrentFrame();
  const { safe } = useFrame();
  return (
    <SceneShell dur={dur} enter="hold" exit="hold">
      <Headline lines={['选中 [3 秒]空白']} align="center" rect={{ ...safe, y: safe.y + 65 }} at={3} />
      <Wave zoom={0.85 + 0.25 * glide(frame, 0, 30)} selection={glide(frame, 24, 17)} label={glide(frame, 36, 14)} />
    </SceneShell>
  );
}
