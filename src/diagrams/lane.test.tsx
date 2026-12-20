import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { describePattern, Lane } from './Lane.tsx';

const items = [
  { beat: 0, length: 4, label: 'G' },
  { beat: 4, length: 4, label: 'D' },
];
const draw = (beat: number | null) =>
  render(
    <Lane
      items={items}
      length={8}
      beatsPerBar={4}
      beat={beat}
      pattern={{ kind: 'strum', steps: ['down', null, 'down', 'up', null, 'up', 'down', 'up'] }}
      description="Chords in order: G, D"
    />,
  ).container;
const now = (container: HTMLElement) => [...container.querySelectorAll('[data-active]')].map((part) => part.textContent);

describe('describePattern', () => {
  it('says what the hand does on each count', () => {
    expect(describePattern({ kind: 'strum', steps: ['down', null, 'loud', 'up'] }, 2)).toBe(
      'Strumming pattern: 1 down, & wait, 2 loud, & up',
    );
    expect(describePattern({ kind: 'pick', steps: [[{ finger: 'p', string: 5 }, { finger: 'a', string: 1 }], [{ finger: 'i', string: 3 }]] }, 2)).toBe(
      'Picking pattern: 1 thumb on string 5 and ring on string 1, 2 index on string 3',
    );
  });
});

describe('Lane', () => {
  it('lights the block and the count at this moment, and nothing when stopped', () => {
    expect(now(draw(null))).toEqual([]);
    expect(now(draw(2))).toEqual(['G', '3']);
    expect(now(draw(5.5))).toEqual(['D', '&']);
  });

  it('counts before the music starts, with no block lit', () => {
    expect(now(draw(-1))).toEqual(['4']);
  });

  it('shows the start again after the end', () => {
    const labels = [...draw(7).querySelectorAll('g[data-active], g')].map((part) => part.textContent);
    expect(labels).toContain('G');
  });

  it('only counts when there is nothing to show', () => {
    render(<Lane length={8} beatsPerBar={4} beat={0} />);
    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByRole('img')).toHaveAccessibleName('4 beats in a bar');
  });
});
