import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChordName, chordWidth } from './ChordName.tsx';

describe('ChordName', () => {
  it.each([
    ['G', 150],
    ['Em', 90],
    ['Bm7', 65],
    ['D/F#', 65],
    ['Asus4', 50],
    ['C#m7b5/G', 50],
  ])('fits %s by changing its width', (name, width) => {
    expect(chordWidth(name)).toBe(width);
  });

  it('keeps the size of the letters until a name is very long', () => {
    render(<ChordName>Asus4</ChordName>);
    expect(screen.getByText('Asus4').style.fontSize).toBe('');
    render(<ChordName>C#m7b5/G</ChordName>);
    expect(screen.getByText('C#m7b5/G').style.fontSize).toBe('0.8em');
  });
});
