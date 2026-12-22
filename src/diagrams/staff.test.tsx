import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { Staff } from './Staff.tsx';

/** The height of each note head, from the top of the drawing. */
const heights = (clef: 'treble' | 'bass', notes: string[]) => {
  const { container } = render(<Staff clef={clef} notes={notes} description="Notes" />);
  return [...container.querySelectorAll('ellipse')].map((head) => Number(head.getAttribute('cy')));
};

/** The five lines, from the bottom. */
const lines = () => {
  const { container } = render(<Staff notes={['C4']} description="Notes" />);
  return [...container.querySelectorAll('line')].slice(0, 5).map((line) => Number(line.getAttribute('y1')));
};

it('puts the same notes on the lines of each staff', () => {
  expect(heights('treble', ['E4', 'G4', 'B4', 'D5', 'F5'])).toEqual(lines());
  expect(heights('bass', ['G2', 'B2', 'D3', 'F3', 'A3'])).toEqual(lines());
});

it('puts middle C on its own line, below a treble staff and above a bass staff', () => {
  const [bottom, , , , top] = lines() as [number, number, number, number, number];
  const gap = bottom - lines()[1]!;
  expect(heights('treble', ['C4'])).toEqual([bottom + gap]);
  expect(heights('bass', ['C4'])).toEqual([top - gap]);
});
