import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import motionDuration from '../src/features/progression/companion-motion.json';
import { companions, type CompanionId } from '../src/features/progression/companions';

const root = resolve('public/worlds/models');
const motions = ['idle', 'greet', 'celebrate'] as const;
const expressions = ['', '-dual', '-smile', '-dual-smile',
  ...['excited', 'curious', 'focused', 'surprised', 'proud', 'thoughtful'].flatMap(expression => ['-' + expression, '-dual-' + expression])];
const parts = ['rings-holo', 'crystals-satellite', 'particles-stardust', 'crown-stellar', 'garden-flower-crown'];

function webp(name: string) {
  const buffer = readFileSync(resolve(root, name + '.webp'));
  expect(buffer.toString('ascii', 0, 4), name).toBe('RIFF');
  expect(buffer.toString('ascii', 8, 12), name).toBe('WEBP');
  return buffer;
}

function expectHd(name: string) {
  const image = webp(name + '-hd');
  expect(image.toString('ascii', 12, 16), name).toBe('VP8X');
  expect(image.readUIntLE(24, 3) + 1, name).toBe(352);
  expect(image.readUIntLE(27, 3) + 1, name).toBe(352);
  return image;
}

function expectMotionClip(id: CompanionId, motion: typeof motions[number], stage = 0) {
  const clip = [id, stage ? `stage-${stage}` : '', motion, 'motion'].filter(Boolean).join('-');
  const name = clip + '-hd';
  const image = expectHd(clip);
  const durations: number[] = [];
  let loops: number | undefined;
  for (let offset = 12; offset + 8 <= image.length;) {
    const kind = image.toString('ascii', offset, offset + 4);
    const size = image.readUInt32LE(offset + 4);
    if (kind === 'ANIM') loops = image.readUInt16LE(offset + 12);
    if (kind === 'ANMF') durations.push(image.readUIntLE(offset + 20, 3));
    offset += 8 + size + (size % 2);
  }
  expect(loops, name).toBe(motion === 'idle' ? 0 : 1);
  const frames = Math.ceil(motionDuration[id][motion] * 24 / 1000);
  // The encoder combines consecutive identical poses into timed holds.
  expect(durations.length, name).toBeGreaterThanOrEqual(Math.ceil(frames * .6));
  expect(durations.reduce((sum, duration) => sum + duration, 0), name).toBe(Math.round(frames * 1000 / 24));
  expect(durations.every(duration => {
    const slots = Math.round(duration * 24 / 1000);
    return slots > 0 && Math.abs(duration - slots * 1000 / 24) < 1;
  }), name).toBe(true);
}

describe('Companion 2D catalogue', () => {
  for (const { id } of companions) it(`${id} has valid sprite strips and equipped art`, () => {
    const poster = webp(id + '-poster');
    expectHd(id + '-poster');
    for (const motion of motions) {
      expect(webp(id + '-' + motion + '-sprite').length).toBeGreaterThan(poster.length);
      expectMotionClip(id, motion);
    }
    for (const part of parts) {
      webp(id + '-' + part);
      expectHd(id + '-' + part);
    }
    for (const stage of [0,1,2,3]) {
      if (stage) expectHd(id + '-stage-' + stage);
      for (const suffix of ['-dual', '-smile', '-dual-smile']) expectHd(id + '-stage-' + stage + suffix);
      if (stage) for (const motion of motions) {
        webp(id + '-stage-' + stage + '-' + motion + '-sprite');
        if (id === 'orbit') expectMotionClip(id, motion, stage);
      }
      for (const expression of expressions) {
        if (!stage && !expression) continue;
        webp(id + '-stage-' + stage + expression);
      }
    }
  });
});
