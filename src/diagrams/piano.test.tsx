import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { pianoVoicings } from '../generated/content.ts';
import { describeVoicing } from './describe.ts';
import { Hand } from './Hand.tsx';
import { Keys } from './Keys.tsx';

const notesIn = (container: HTMLElement, selector = '[data-note]') =>
  [...container.querySelectorAll<SVGElement>(selector)].map((key) => key.dataset.note);

describe('Keys', () => {
  it('draws white keys first and black keys on top', () => {
    const { container } = render(<Keys description="Keys" />);
    expect(notesIn(container)).toEqual([
      ...['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4'],
      ...['C#4', 'D#4', 'F#4', 'G#4', 'A#4'],
    ]);
  });

  it('marks fingers, hands and the keys sounding now', () => {
    const { container } = render(
      <Keys
        description="Keys"
        marks={[
          { note: 'C4', finger: 1, hand: 'right', active: true },
          { note: 'Bb4', finger: 4, hand: 'left' },
        ]}
      />,
    );
    expect(notesIn(container, '[data-active]')).toEqual(['C4']);
    expect(screen.getByText('R')).toBeInTheDocument();
    expect(screen.getByText('L')).toBeInTheDocument();
    expect(container.querySelector('[data-note="A#4"]')).toHaveTextContent('4');
  });

  it('reports the key pressed by pointer and by keyboard', async () => {
    const onPress = vi.fn();
    render(<Keys description="Keys" onPress={onPress} />);
    fireEvent.pointerDown(screen.getByRole('button', { name: 'F sharp' }));
    expect(onPress).toHaveBeenLastCalledWith('F#4');
    screen.getByRole('button', { name: 'C' }).focus();
    await userEvent.keyboard(' ');
    expect(onPress).toHaveBeenLastCalledWith('C4');
  });
});

describe('Keys standing up', () => {
  it('puts the low keys at the top, with the width asked for', () => {
    const { container } = render(<Keys upright to="E4" sizes={[50, 200, 50]} />);
    const edge = (note: string, name: string) =>
      Number(container.querySelector(`[data-note="${note}"] rect`)!.getAttribute(name));
    expect(edge('C4', 'y')).toBeLessThan(edge('D4', 'y'));
    expect(edge('D4', 'height')).toBeGreaterThan(3 * edge('C4', 'height'));
    expect(edge('C4', 'x')).toBe(edge('E4', 'x'));
  });
});

describe('Hand', () => {
  it('numbers five fingers for piano and four for guitar', () => {
    const numbers = (instrument: 'guitar' | 'piano') =>
      [...render(<Hand hand="left" instrument={instrument} />).container.querySelectorAll('text')].map(
        (text) => text.textContent,
      );
    expect(numbers('piano')).toEqual(['1', '2', '3', '4', '5']);
    expect(numbers('guitar')).toEqual(['1', '2', '3', '4']);
  });
});

it('describes a piano chord', () => {
  expect(describeVoicing(pianoVoicings.find((v) => v.chord === 'C')!)).toBe(
    'Right hand: C with finger 1, E with finger 3, G with finger 5.',
  );
});
