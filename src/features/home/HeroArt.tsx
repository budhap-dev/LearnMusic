import type { Instrument } from '../../storage/preferences.ts';

/** Six strings, plucked one after another. */
function Strings() {
  return (
    <svg aria-hidden="true" viewBox="0 0 360 132" preserveAspectRatio="none" className="absolute inset-0 size-full">
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const y = 14 + i * 21;
        return (
          <g key={i} transform={`translate(0 ${y})`}>
            <path
              d="M0 0Q90 -15 180 0T360 0"
              className="decor animate-vibrate stroke-string"
              // Not quite 0, because browsers do not draw a shape with no height.
              style={{ transform: 'scaleY(0.02)', animationDelay: `${300 + (5 - i) * 110}ms` }}
              fill="none"
              strokeWidth={1 + i * 0.6}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        );
      })}
    </svg>
  );
}

const black = [1, 2, 4, 5, 6, 8, 9, 11, 12, 13];

/** Two octaves, with a run of keys dipping from left to right. */
function Keys() {
  return (
    <svg aria-hidden="true" viewBox="0 0 560 150" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 size-full">
      {Array.from({ length: 14 }, (_, i) => (
        <rect
          key={i}
          x={i * 40 + 1.5}
          y="-20"
          width="37"
          height="160"
          rx="6"
          className={i % 2 === 0 ? 'decor animate-key-dip fill-key-white' : 'fill-key-white'}
          style={i % 2 === 0 ? { animationDelay: `${300 + i * 60}ms` } : undefined}
        />
      ))}
      {black.map((i) => (
        <rect key={i} x={i * 40 - 13} y="-20" width="26" height="104" rx="4" className="fill-key-black" />
      ))}
    </svg>
  );
}

/** A piece of the instrument, ringing once. */
export const HeroArt = ({ instrument }: { instrument: Instrument }) => (
  <div className={`relative -mx-4 h-36 overflow-hidden md:mx-0 ${instrument === 'guitar' ? 'border-y-4 border-bone bg-wood' : 'border-t-8 border-felt bg-lane'}`}>
    {instrument === 'guitar' ? <Strings /> : <Keys />}
  </div>
);
