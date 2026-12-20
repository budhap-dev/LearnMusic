import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { SongParts } from './SongParts.tsx';

const parts = [
  { label: 'Verse', bars: 8 },
  { label: 'Outro', bars: 4 },
];

it('repeats a part when pressed, and goes back to the whole song when pressed again', async () => {
  const onChoose = vi.fn();
  const { rerender } = render(<SongParts parts={parts} current={0} progress={0.5} only={-1} onChoose={onChoose} />);
  await userEvent.click(screen.getByRole('button', { name: 'Outro' }));
  expect(onChoose).toHaveBeenLastCalledWith(1);

  rerender(<SongParts parts={parts} current={1} progress={0} only={1} onChoose={onChoose} />);
  const outro = screen.getByRole('button', { name: 'Outro', pressed: true });
  expect(outro).toHaveAttribute('aria-current', 'true');
  await userEvent.click(outro);
  expect(onChoose).toHaveBeenLastCalledWith(-1);
});
