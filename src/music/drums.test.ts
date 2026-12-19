import { describe, expect, it } from 'vitest';
import { drumBar, type DrumId } from './drums.ts';

const beats = (id: DrumId, beatsPerBar: number, sound: string) =>
  drumBar(id, beatsPerBar)
    .filter((hit) => hit.sound === sound)
    .map((hit) => hit.beat);

describe('drumBar', () => {
  it.each(['soft', 'simple', 'busy'] as const)('%s marks beat 1 and stays inside the bar', (id) => {
    for (const beatsPerBar of [3, 4, 6]) {
      expect(beats(id, beatsPerBar, 'kick')[0]).toBe(0);
      for (const { beat } of drumBar(id, beatsPerBar)) {
        expect(beat).toBeGreaterThanOrEqual(0);
        expect(beat).toBeLessThan(beatsPerBar);
      }
    }
  });

  it('puts the snare on 2 and 4, or on 4 of six', () => {
    expect(beats('simple', 4, 'snare')).toEqual([1, 3]);
    expect(beats('simple', 3, 'snare')).toEqual([1, 2]);
    expect(beats('simple', 6, 'snare')).toEqual([3]);
  });

  it('plays the cymbal twice as often in the busy beat', () => {
    expect(beats('simple', 4, 'hat')).toEqual([0, 1, 2, 3]);
    expect(beats('busy', 4, 'hat')).toHaveLength(8);
  });

  it('is silent when there are no drums', () => expect(drumBar('none', 4)).toEqual([]));
});
