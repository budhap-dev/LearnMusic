// A still copy of a neck or of keys, for the moment in which the real one has already changed.

const settle = 'cubic-bezier(0.2, 0, 0, 1)';
export const CHANGE: KeyframeAnimationOptions = { duration: 350, easing: settle };

export interface Ghost {
  node: HTMLElement;
  /** Where it is on the screen. */
  rect: DOMRect;
}

/** Copies an element. It is not on the page until `leave` puts it there. */
export function copy(element: HTMLElement): Ghost {
  const rect = element.getBoundingClientRect();
  const node = element.cloneNode(true) as HTMLElement;
  // The copy is only a picture: nothing may find, read or reach the things in it.
  for (const part of [node, ...node.querySelectorAll('*')]) {
    for (const { name } of [...part.attributes]) if (name.startsWith('data-')) part.removeAttribute(name);
  }
  node.className = 'ghost';
  node.inert = true;
  node.setAttribute('aria-hidden', 'true');
  return { node, rect };
}

/**
 * Shows the copy where the element was, plays its way out, and takes it away. `clip` cuts off
 * what goes past one side of the screen, as an `inset()`.
 */
export function leave({ node, rect }: Ghost, keyframes: Keyframe[], clip = '') {
  const box = document.createElement('div');
  box.className = 'ghost-box';
  box.style.clipPath = clip;
  box.append(node);
  Object.assign(node.style, {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    right: 'auto',
    bottom: 'auto',
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  });
  document.body.append(box);
  const gone = () => box.remove();
  node.animate(keyframes, { ...CHANGE, fill: 'forwards' }).finished.then(gone, gone);
}
