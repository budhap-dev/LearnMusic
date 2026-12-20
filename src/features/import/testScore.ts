/** A small MusicXML file for tests. Each bar is the inside of a <measure>. */
export const score = (bars: string[], { beats = '4', unit = '4', fifths = 0, more = '' } = {}) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">
<score-partwise version="4.0">
  <work><work-title>Test Tune</work-title></work>
  <identification><creator type="composer">Nobody</creator></identification>
  <part-list><score-part id="P1"><part-name>Flute</part-name></score-part></part-list>
  <part id="P1">${bars
    .map(
      (bar, i) => `<measure number="${i + 1}">${
        i === 0
          ? `<attributes><divisions>2</divisions><key><fifths>${fifths}</fifths></key><time><beats>${beats}</beats><beat-type>${unit}</beat-type></time>${more}</attributes><direction><sound tempo="96"/></direction>`
          : ''
      }${bar}</measure>`,
    )
    .join('')}</part>
</score-partwise>`;

/** One note. The length is in half beats of a quarter note. */
export const note = (name: string, length: number, more = '') => {
  const [, step, sign, octave] = /^([A-G])([#b]?)(\d)$/.exec(name)!;
  const alter = sign ? `<alter>${sign === '#' ? 1 : -1}</alter>` : '';
  return `<note>${more}<pitch><step>${step}</step>${alter}<octave>${octave}</octave></pitch><duration>${length}</duration></note>`;
};

export const rest = (length: number) => `<note><rest/><duration>${length}</duration></note>`;
