// Flat drawings for lessons about the instrument and how to sit.

export type GuitarPart = 'body' | 'neck' | 'head' | 'strings';

const partNames: Record<GuitarPart, string> = {
  body: 'Body',
  neck: 'Neck and frets',
  head: 'Head and tuning pegs',
  strings: 'Strings',
};

const partX: Record<GuitarPart, number> = { body: 268, neck: 148, head: 42, strings: 180 };

interface GuitarPartsProps {
  highlight?: GuitarPart;
  leftHanded?: boolean;
  className?: string;
}

export function GuitarParts({ highlight, leftHanded = false, className }: GuitarPartsProps) {
  const dim = (part: GuitarPart) => ({ opacity: !highlight || highlight === part ? 1 : 0.25 });
  const labelX = highlight ? Math.min(268, Math.max(92, partX[highlight])) : 180;
  const flip = (x: number) => (leftHanded ? 360 - x : x);

  return (
    <svg
      role="img"
      aria-label={`A guitar${highlight ? `. This part is the ${partNames[highlight].toLowerCase()}` : ''}`}
      viewBox="0 0 360 196"
      className={`ground ${className ?? ''}`}
    >
      <g transform={leftHanded ? 'translate(360 0) scale(-1 1)' : undefined}>
        <g style={dim('body')}>
          <circle cx="234" cy="78" r="46" className="fill-felt" />
          <circle cx="294" cy="78" r="60" className="fill-felt" />
          <circle cx="240" cy="78" r="21" className="fill-fret" />
          <circle cx="240" cy="78" r="16" className="fill-key-black" />
          <rect x="302" y="56" width="10" height="44" rx="3" className="fill-key-black" />
        </g>
        <g style={dim('neck')}>
          <rect x="62" y="65" width="158" height="26" className="fill-wood stroke-fret" strokeWidth="2" />
          {[84, 105, 125, 144, 162, 179, 195, 209].map((x) => (
            <line key={x} x1={x} x2={x} y1="65" y2="91" className="stroke-fret" strokeWidth="3" />
          ))}
        </g>
        <g style={dim('head')}>
          {[20, 36, 52].flatMap((x) =>
            [50, 106].map((y) => <circle key={`${x} ${y}`} cx={x} cy={y} r="6.5" className="fill-muted" />),
          )}
          <path d="M62 65L10 56v44l52-9z" className="fill-bone" />
          <rect x="60" y="63" width="5" height="30" className="fill-text" />
        </g>
        <g style={dim('strings')}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line
              key={i}
              x1="22"
              x2="306"
              y1={68.5 + i * 3.8}
              y2={68.5 + i * 3.8}
              className="stroke-string"
              strokeWidth={highlight === 'strings' ? 2 : 1.1}
            />
          ))}
        </g>
      </g>
      {highlight && (
        <>
          <line
            x1={flip(partX[highlight])}
            x2={flip(partX[highlight])}
            y1={highlight === 'body' ? 142 : 116}
            y2="162"
            className="stroke-text"
            strokeWidth="3"
          />
          <text x={flip(labelX)} y="184" fontSize="20" fontWeight="700" textAnchor="middle" className="fill-text">
            {partNames[highlight]}
          </text>
        </>
      )}
    </svg>
  );
}

interface PictureProps {
  leftHanded?: boolean;
  className?: string;
}

export function GuitarPosture({ leftHanded = false, className }: PictureProps) {
  return (
    <svg
      role="img"
      aria-label="A player sitting upright on a chair. The guitar rests on one leg and its neck points slightly upwards."
      viewBox="0 0 320 264"
      className={`ground ${className ?? ''}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform={leftHanded ? 'translate(320 0) scale(-1 1)' : undefined}>
        <rect x="104" y="188" width="112" height="14" rx="5" className="fill-fret" />
        <path d="M114 202v54M206 202v54" className="stroke-fret" strokeWidth="9" />
        <path d="M144 180l-26 12v58M176 180l26 12v58" className="stroke-text" strokeWidth="24" />
        <rect x="126" y="88" width="68" height="104" rx="26" className="fill-inlay" />
        <circle cx="160" cy="50" r="27" className="fill-lane-block" />
        <path d="M133 46a27 27 0 0 1 54 0c-14-9-34-12-54 0z" className="fill-text" />
        <path d="M184 104l40 48 22-28" className="stroke-inlay" strokeWidth="19" />
        <g>
          <circle cx="124" cy="160" r="33" className="fill-felt" />
          <circle cx="158" cy="150" r="25" className="fill-felt" />
          <path d="M162 148l106-34" className="stroke-fret" strokeWidth="12" strokeLinecap="butt" />
          <path d="M264 115l22-7" className="stroke-bone" strokeWidth="18" strokeLinecap="butt" />
          <circle cx="150" cy="152" r="10" className="fill-key-black" />
        </g>
        <circle cx="246" cy="122" r="11" className="fill-lane-block" />
        <path d="M136 104l-46 34 44 20" className="stroke-inlay" strokeWidth="19" />
        <circle cx="140" cy="160" r="11" className="fill-lane-block" />
      </g>
    </svg>
  );
}

export function PianoPosture({ className }: PictureProps) {
  return (
    <svg
      role="img"
      aria-label="A player at a piano, seen from the side. Back straight, feet flat, and forearms level with the keys."
      viewBox="0 0 320 264"
      className={`ground ${className ?? ''}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="226" y="64" width="84" height="192" rx="8" className="fill-felt" />
      <rect x="196" y="146" width="62" height="14" rx="3" className="fill-key-white stroke-key-black" strokeWidth="2" />
      <rect x="200" y="160" width="40" height="16" className="fill-felt" />
      <path d="M206 176v80" className="stroke-piano" strokeWidth="10" strokeLinecap="butt" />
      <rect x="52" y="194" width="70" height="13" rx="5" className="fill-fret" />
      <path d="M62 207v49M112 207v49" className="stroke-fret" strokeWidth="9" />
      <path d="M90 180h66v70h20" className="stroke-text" strokeWidth="24" />
      <path d="M90 176V112" className="stroke-inlay" strokeWidth="48" />
      <circle cx="94" cy="50" r="27" className="fill-lane-block" />
      <path d="M68 58a27 27 0 0 1 48-24c-16 2-26 10-28 26z" className="fill-text" />
      <path d="M92 108l14 38h62" className="stroke-inlay" strokeWidth="19" />
      <path d="M174 146q18-12 28-2" className="stroke-hand" strokeWidth="15" />
      <path d="M128 122h86" className="stroke-text" strokeWidth="3" strokeDasharray="7 8" />
    </svg>
  );
}

/** Two close-ups: a finger right behind the fret, and one too far away. */
export function PressNearFret({ leftHanded = false, className }: PictureProps) {
  const panel = (x: number, good: boolean) => (
    <g transform={`translate(${x} 0)`}>
      <g transform={leftHanded ? 'translate(150 0) scale(-1 1)' : undefined}>
        <rect x="4" y="10" width="142" height="92" rx="8" className="fill-wood" />
        <path d="M24 10v92M126 10v92" className="stroke-fret" strokeWidth="7" />
        <path d="M4 56h142" className="stroke-string" strokeWidth="3" />
        <circle cx={good ? 105 : 46} cy="56" r="17" className="fill-pop-1" />
      </g>
      <path
        d={good ? 'M30 132l9 10 17-20' : 'M32 122l20 20m0-20l-20 20'}
        fill="none"
        className={good ? 'stroke-ok' : 'stroke-muted'}
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="68" y="139" fontSize="19" fontWeight="700" className="fill-text">
        {good ? 'Clear' : 'Buzzes'}
      </text>
    </g>
  );
  return (
    <svg
      role="img"
      aria-label="Press just behind the fret, almost touching it, for a clear note. Pressing far from the fret makes a buzz."
      viewBox="0 0 320 156"
      className={`ground ${className ?? ''}`}
    >
      {panel(0, true)}
      {panel(168, false)}
    </svg>
  );
}

export function Capo({ leftHanded = false, className }: PictureProps) {
  const flip = (x: number) => (leftHanded ? 320 - x : x);
  return (
    <svg
      role="img"
      aria-label="A capo clamped across all six strings, just behind fret 2. Count frets from the capo, as if it were the end of the neck."
      viewBox="0 0 320 176"
      className={`ground ${className ?? ''}`}
      fontSize="17"
      fontWeight="700"
      textAnchor="middle"
    >
      <g transform={leftHanded ? 'translate(320 0) scale(-1 1)' : undefined}>
        <rect x="20" y="28" width="292" height="100" className="fill-wood" />
        <path d="M84 28v100M148 28v100M212 28v100M276 28v100" className="stroke-fret" strokeWidth="6" />
        <path d="M20 22v112" className="stroke-text" strokeWidth="9" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M20 ${38 + i * 16}h292`} className="stroke-string" strokeWidth={1.5 + i * 0.5} />
        ))}
        <rect x="112" y="14" width="24" height="128" rx="10" className="fill-accent" />
      </g>
      <g className="fill-text">
        <text x={flip(124)} y="166">
          Capo
        </text>
        <text x={flip(180)} y="166">
          1
        </text>
        <text x={flip(244)} y="166">
          2
        </text>
      </g>
    </svg>
  );
}
