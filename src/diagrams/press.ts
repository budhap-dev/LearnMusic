import type { KeyboardEvent, SVGProps } from 'react';

/** Makes an SVG shape behave like a button. */
export function pressProps(onPress: () => void): SVGProps<SVGRectElement> {
  return {
    role: 'button',
    tabIndex: 0,
    onPointerDown: onPress,
    // Screen readers send a click with no pointer press before it.
    onClick: (event) => {
      if (event.detail === 0) onPress();
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      onPress();
    },
  };
}
