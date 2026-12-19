import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { InlayShape, Neck, type NeckView } from './Neck.tsx';
import { fretWires } from './spacing.ts';

/** The places the neck gives to whatever lies on it. */
function view(props: { sideways?: boolean; leftHanded?: boolean; wires?: number[] }) {
  let found: NeckView | undefined;
  render(
    <Neck length={400} breadth={200} head={40} {...props}>
      {(neck) => {
        found = neck;
        return null;
      }}
    </Neck>,
  );
  return found!;
}

describe('fretWires', () => {
  it('gets narrower like a real guitar', () => {
    expect(fretWires(5, 100).map((x) => Math.round(x * 10) / 10)).toEqual([21.4, 41.6, 60.7, 78.7, 95.7]);
  });
});

describe('Neck', () => {
  it('has the low string on the left when upright, and at the bottom when sideways', () => {
    const up = view({});
    expect(up.at(6, 1).x).toBeLessThan(up.at(1, 1).x);
    expect(up.at(6, 1).y).toBeLessThan(up.at(6, 2).y);
    const across = view({ sideways: true });
    expect(across.at(6, 1).y).toBeGreaterThan(across.at(1, 1).y);
    expect(across.at(6, 1).x).toBeLessThan(across.at(6, 2).x);
  });

  it('turns around for left-handed players', () => {
    const up = view({ leftHanded: true });
    expect(up.at(6, 1).x).toBeGreaterThan(up.at(1, 1).x);
    const across = view({ sideways: true, leftHanded: true });
    expect(across.at(6, 1).x).toBeGreaterThan(across.at(6, 2).x);
    expect(across.at(6, 1).y).toBeGreaterThan(across.at(1, 1).y);
  });

  it('puts a finger just behind its wire, not in the middle of a wide fret', () => {
    const { at, middle } = view({ wires: [100, 300] });
    expect(at(3, 2).y).toBeGreaterThan(middle(2).y);
    expect(at(3, 2).y).toBeLessThan(350);
  });

  it('lights and fades strings, and draws the marks of the theme', () => {
    const { container } = render(
      <InlayShape value="M1 1h2v2z">
        <Neck length={400} breadth={200} frets={12} lit={[2]} faint={[6]} />
      </InlayShape>,
    );
    const string = (number: number) => container.querySelector(`[data-string="${number}"]`)!;
    expect(string(2)).toHaveAttribute('data-lit');
    expect(string(6)).toHaveAttribute('opacity');
    expect(string(1)).not.toHaveAttribute('data-lit');
    // Frets 3, 5, 7 and 9 have one mark each, and fret 12 has two.
    expect(container.querySelectorAll('[d="M1 1h2v2z"]')).toHaveLength(6);
  });
});
