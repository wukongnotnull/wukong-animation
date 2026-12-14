import React from 'react';
import { useCurrentFrame } from 'remotion';
import { glide, Headline, SceneShell, useFrame } from '@wka/style';
import type { ShotProps } from '@wka/style';
import { Wave } from '@wka/film/shots/panel';

export default function S01({ dur }: ShotProps) {
  const frame = useCurrentFrame();
  const { safe } = useFrame();
  return (
    <SceneShell dur={dur} exit="hold">
      <Headline lines={['这段录音，[哪里能剪？]']} align="center" rect={{ ...safe, y: safe.y + 65 }} at={3} />
      <Wave zoom={0.85} drawn={glide(frame, 0, 57)} />
    </SceneShell>
  );
}
