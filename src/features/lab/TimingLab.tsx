import { useEffect, useMemo, useState } from 'react';
import { useBeat, useTrack, useTransport } from '../../audio/hooks.ts';
import { eventAt, trackLength, type Track } from '../../audio/track.ts';
import { beatNow, getState, heardNow, onBeatScheduled } from '../../audio/transport.ts';
import { ChordDiagram } from '../../diagrams/ChordDiagram.tsx';
import { Keyboard } from '../../diagrams/Keyboard.tsx';
import { StrumPattern } from '../../diagrams/StrumPattern.tsx';
import { Timeline } from '../../diagrams/Timeline.tsx';
import { guitarShapes, pianoVoicings } from '../../generated/content.ts';
import { shapeNotes } from '../../music/guitar.ts';
import { usePreferences } from '../../storage/preferences.ts';
import { PlayerControls } from '../player/PlayerControls.tsx';

const chords = ['G', 'C', 'Am', 'G'];
const strums: ('down' | 'up' | null)[] = ['down', null, 'down', 'up', null, 'up', 'down', 'up'];
const BEATS = 4;

/** The largest gap, in milliseconds, between a beat being heard and being drawn. */
function useLargestGap(): number | null {
  const { status } = useTransport();
  const [gap, setGap] = useState<number | null>(null);

  useEffect(() => {
    if (status !== 'playing') return;
    const scheduled: { beat: number; time: number; bpm: number }[] = [];
    const unsubscribe = onBeatScheduled((beat, time) => {
      scheduled.push({ beat, time, bpm: getState().bpm });
      if (scheduled.length > 8) scheduled.shift();
    });
    let largest = 0;
    let frame = requestAnimationFrame(function check() {
      const heard = heardNow();
      const drawn = beatNow();
      const { bpm } = getState();
      const latest = scheduled.findLast((item) => item.time <= heard);
      // Skip the beat in which the speed changed: it has no single length.
      if (latest && drawn !== null && latest.bpm === bpm) {
        const sinceHeard = heard - latest.time;
        const sinceDrawn = ((drawn - latest.beat) * 60) / bpm;
        if (sinceHeard < 60 / bpm) {
          largest = Math.max(largest, Math.abs(sinceHeard - sinceDrawn) * 1000);
          setGap(Math.round(largest));
        }
      }
      frame = requestAnimationFrame(check);
    });
    return () => {
      unsubscribe();
      cancelAnimationFrame(frame);
    };
  }, [status]);

  return gap;
}

/** Every moving diagram following one transport. */
export function TimingLab() {
  const { instrument, guitarHand } = usePreferences();
  const gap = useLargestGap();

  const track = useMemo<Track>(
    () => ({
      instrument,
      beatsPerBar: BEATS,
      events: chords.flatMap((chord, bar) =>
        strums.flatMap((strum, step) => {
          if (!strum) return [];
          const notes =
            instrument === 'guitar'
              ? shapeNotes(guitarShapes.find((s) => s.chord === chord)!.frets)
              : pianoVoicings.find((v) => v.chord === chord)!.notes;
          return [{ beat: bar * BEATS + step / 2, length: 0.5, notes, strum }];
        }),
      ),
    }),
    [instrument],
  );
  useTrack(track, 80);

  const beat = useBeat((b) => b) ?? 0;
  const length = trackLength(track);
  const bar = Math.max(0, Math.floor(beat / BEATS)) % chords.length;
  const items = chords.map((label, i) => ({ beat: i * BEATS, length: BEATS, label }));
  const step = beat < 0 ? null : Math.floor((beat % BEATS) * 2);
  const sounding = eventAt(track.events, beat) >= 0;
  const shape = (chord: string) => guitarShapes.find((s) => s.chord === chord)!;
  const voicing = pianoVoicings.find((v) => v.chord === chords[bar])!;

  return (
    <section aria-label="Timing" className="space-y-4">
      <h2 className="text-xl">Everything on one clock</h2>
      <Timeline
        items={items}
        length={length}
        beatsPerBar={BEATS}
        beat={beat}
        loop
        description={`Chords: ${chords.join(', ')}`}
        className="w-full"
      />
      <StrumPattern steps={strums} beatsPerBar={BEATS} active={step} className="mx-auto w-full max-w-sm" />
      <div className="grid gap-4 sm:grid-cols-2">
        <ChordDiagram
          shape={shape(chords[bar]!)}
          next={shape(chords[(bar + 1) % chords.length]!)}
          progress={Math.max(0, (beat % BEATS) - (BEATS - 1))}
          activeStrings={sounding ? [1, 2, 3, 4, 5, 6] : []}
          leftHanded={guitarHand === 'left'}
          className="mx-auto w-48"
        />
        <Keyboard
          from="C4"
          to="E5"
          description="The chord playing now"
          marks={voicing.notes.map((note) => ({ note, active: sounding }))}
          className="w-full"
        />
      </div>
      <PlayerControls />
      <p>
        Largest gap between sound and picture:{' '}
        <strong data-testid="gap">{gap === null ? 'press Play' : `${gap} ms`}</strong>
      </p>
      <p>
        Beat: <span data-testid="beat">{Math.floor(beat)}</span>
      </p>
    </section>
  );
}
