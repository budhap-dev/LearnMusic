import {
  AlphaTabApi,
  FontFileFormat,
  LayoutMode,
  NotationElement,
  PlayerMode,
  Settings,
  StaveProfile,
  model,
} from '@coderline/alphatab/core';
import musicFont from '@coderline/alphatab/font/Bravura.woff2?url';

// The only file that loads alphaTab. It is large, so import this file only when a score is
// opened. alphaTab draws, and nothing more: src/audio/ keeps the time and makes the sound.

/** Where a note is on the page. */
export interface Place {
  /** From 0, counted in beats. */
  beat: number;
  /** The middle of the note, in pixels. */
  x: number;
  /** The classes that alphaTab gives to everything it draws for the notes that start here. */
  classNames: string[];
}

export interface Engraving {
  places: Place[];
  width: number;
  height: number;
  remove: () => void;
}

interface Options {
  tab: boolean;
  ticksPerBeat: number;
  /** First and last bar, counted from 1. */
  bars?: [number, number];
  /** The staves whose notes are played, counted from 0 at the top. */
  staves?: number[];
}

const hidden = [
  NotationElement.ScoreTitle,
  NotationElement.TrackNames,
  NotationElement.GuitarTuning,
  NotationElement.EffectDynamics,
  NotationElement.EffectTempo,
];

/** Draws a score on one long line inside an element. */
export function engrave(
  element: HTMLElement,
  tex: string,
  { tab, ticksPerBeat, bars, staves: followed = [0] }: Options,
): Promise<Engraving> {
  const settings = new Settings();
  settings.core.useWorkers = false;
  settings.core.enableLazyLoading = false;
  settings.core.smuflFontSources = new Map([[FontFileFormat.Woff2, musicFont]]);
  settings.player.playerMode = PlayerMode.Disabled;
  settings.display.layoutMode = LayoutMode.Horizontal;
  settings.display.staveProfile = tab ? StaveProfile.ScoreTab : StaveProfile.Score;
  settings.display.scale = 1.15;
  if (bars) {
    settings.display.startBar = bars[0];
    settings.display.barCount = bars[1] - bars[0] + 1;
  }
  for (const item of hidden) settings.notation.elements.set(item, false);

  // index.css turns these two into theme colours.
  const notes = new model.Color(0, 0, 0);
  const lines = new model.Color(128, 128, 128);
  Object.assign(settings.display.resources, {
    mainGlyphColor: notes,
    secondaryGlyphColor: lines,
    scoreInfoColor: notes,
    staffLineColor: lines,
    barSeparatorColor: lines,
    barNumberColor: lines,
  });

  const api = new AlphaTabApi(element, settings);
  const remove = () => {
    api.destroy();
    element.replaceChildren();
  };

  return new Promise((resolve, reject) => {
    api.error.on((error) => {
      remove();
      reject(error);
    });
    api.postRenderFinished.on(() => {
      const system = api.boundsLookup?.staffSystems[0];
      if (!system) return;
      const places = new Map<number, Place>();
      for (const { bars: staves } of system.bars) {
        for (const staff of followed) {
          for (const { beat, onNotesX } of staves[staff]?.beats ?? []) {
            if (beat.isRest) continue;
            const at = beat.absolutePlaybackStart / ticksPerBeat;
            const place = places.get(at);
            if (place) place.classNames.push(`b${beat.id}`);
            else places.set(at, { beat: at, x: onNotesX, classNames: [`b${beat.id}`] });
          }
        }
      }
      resolve({
        places: [...places.values()].sort((a, b) => a.beat - b.beat),
        width: system.realBounds.x + system.realBounds.w,
        height: element.offsetHeight,
        remove,
      });
    });
    api.tex(tex);
  });
}
