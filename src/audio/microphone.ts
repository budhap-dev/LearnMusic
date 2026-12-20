// Sound from the microphone stays in this tab. It is looked at and forgotten, never
// recorded, saved or sent.

export interface Microphone {
  sampleRate: number;
  /** Fills the array with the newest sound. */
  read: (into: Float32Array<ArrayBuffer>) => void;
  close: () => void;
}

export const MIC_SAMPLES = 4096;

/** False in old browsers, and on pages that are not served over HTTPS. */
export const hasMicrophone = () => 'mediaDevices' in navigator && 'getUserMedia' in navigator.mediaDevices;

/**
 * Asks for the microphone. Call it from a tap or key press. Rejects if the student says no.
 * `samples` is how much of the newest sound to keep for reading, and must be a power of two.
 */
export async function openMicrophone(samples = MIC_SAMPLES): Promise<Microphone> {
  // Made before the question, because Safari allows it only during the tap.
  const context = new AudioContext();
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      // These settings are made for speech, and bend or cut musical notes.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (error) {
    void context.close();
    throw error;
  }
  if (context.state !== 'running') await context.resume();
  const analyser = context.createAnalyser();
  analyser.fftSize = samples;
  // Not connected to the speakers, so nothing is played back.
  const source = context.createMediaStreamSource(stream);
  source.connect(analyser);

  return {
    sampleRate: context.sampleRate,
    read: (into) => analyser.getFloatTimeDomainData(into),
    close: () => {
      source.disconnect();
      stream.getTracks().forEach((track) => track.stop());
      void context.close();
    },
  };
}
