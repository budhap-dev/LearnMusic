import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { guitarShapes } from '../generated/content.ts';
import { ChordDiagram } from './ChordDiagram.tsx';
import { describeShape } from './describe.ts';
import { Fretboard } from './Fretboard.tsx';

const shape = (chord: string) => guitarShapes.find((s) => s.chord === chord)!;

/** Where a finger is drawn, as [x, y]. */
function position(container: HTMLElement, finger: number) {
  const dot = container.querySelector<SVGElement>(`[data-finger="${finger}"]`)!;
  return dot.style.transform.match(/[\d.]+(?=px)/g)!.map(Number) as [number, number];
}

describe('describeShape', () => {
  it('says where each finger goes and which strings to leave out', () => {
    expect(describeShape(shape('G'))).toBe(
      'G major: middle finger on string 6, fret 3; index finger on string 5, fret 2; ring finger on string 1, fret 3. Play all six strings.',
    );
    expect(describeShape(shape('C'))).toContain('Do not play string 6.');
    expect(describeShape(shape('D'))).toContain('Do not play strings 6 and 5.');
  });
});

describe('ChordDiagram', () => {
  it('draws low E on the left, and on the right when left-handed', () => {
    const right = render(<ChordDiagram shape={shape('G')} />);
    const [lowE] = position(right.container, 2);
    const [highE] = position(right.container, 3);
    expect(lowE).toBeLessThan(highE);

    const left = render(<ChordDiagram shape={shape('G')} leftHanded />);
    expect(position(left.container, 2)[0]).toBe(highE);
    expect(position(left.container, 3)[0]).toBe(lowE);
  });

  it('moves fingers part of the way to the next chord', () => {
    const at = (progress: number) =>
      position(
        render(<ChordDiagram shape={shape('Em')} next={shape('G')} progress={progress} />).container,
        2,
      );
    const [start, middle, end] = [at(0), at(0.5), at(1)];
    expect(middle[0]).toBeCloseTo((start[0] + end[0]) / 2);
    expect(middle[1]).toBeCloseTo((start[1] + end[1]) / 2);
  });
});

describe('ChordDiagram high on the neck', () => {
  it('shows shapes that are far apart one after the other, each with its own frets', () => {
    const at = (progress: number) =>
      render(<ChordDiagram shape={shape('E')} next={shape('C#m')} progress={progress} />).container;
    const fret = (container: HTMLElement) => [...container.querySelectorAll('text.fill-bone')].map((t) => t.textContent);
    expect(fret(at(0.4))).toEqual([]); // E is at the nut, so it needs no number.
    expect(fret(at(0.6))).toEqual(['4']);
    const inside = [...at(0.6).querySelectorAll<SVGElement>('[data-finger]')].map(
      (dot) => dot.style.transform.match(/[\d.]+(?=px)/g)!.map(Number)[1]!,
    );
    expect(Math.max(...inside)).toBeLessThan(290);
  });
});

describe('Fretboard', () => {
  it('reports the string and fret pressed by pointer and by keyboard', async () => {
    const onPress = vi.fn();
    render(<Fretboard description="Neck" onPress={onPress} />);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'String 2, fret 3' }));
    expect(onPress).toHaveBeenLastCalledWith(2, 3);

    screen.getByRole('button', { name: 'String 1, open' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(onPress).toHaveBeenLastCalledWith(1, 0);
    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('turns around for left-handed players', () => {
    const x = (leftHanded: boolean) => {
      const { container } = render(
        <Fretboard description="Neck" leftHanded={leftHanded} notes={[{ string: 1, fret: 1 }, { string: 1, fret: 3 }]} />,
      );
      return [...container.querySelectorAll<SVGElement>('[data-note]')].map((dot) =>
        parseFloat(/translate\(([\d.]+)/.exec(dot.style.transform)![1]!),
      );
    };
    const [right, left] = [x(false), x(true)];
    expect(right[0]).toBeLessThan(right[1]!);
    expect(left[0]).toBeGreaterThan(left[1]!);
  });
});
