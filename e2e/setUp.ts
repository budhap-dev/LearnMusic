import type { Page } from '@playwright/test';

/** The choices about how a song is played, in the Set up panel. */
export const setUp = {
  open: (page: Page) => page.getByRole('button', { name: 'Set up' }).click(),
  close: (page: Page) => page.getByRole('button', { name: 'Close', exact: true }).click(),
  /** One choice in the panel. Where there is room, the same choice is beside the chord too. */
  choice: (page: Page, name: string) => page.getByRole('dialog').getByRole('combobox', { name }),
};
