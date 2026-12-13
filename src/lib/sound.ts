type SoundCue = 'start' | 'combo' | 'nitro' | 'win' | 'finish';

let audioContext: AudioContext | null = null;

const sequences: Record<SoundCue, { notes: number[]; spacing: number; duration: number; waveform: OscillatorType }> = {
  start: { notes: [440, 660], spacing: 0.09, duration: 0.12, waveform: 'triangle' },
  combo: { notes: [740], spacing: 0, duration: 0.08, waveform: 'sine' },
  nitro: { notes: [392, 587, 784], spacing: 0.07, duration: 0.16, waveform: 'sawtooth' },
  win: { notes: [523, 659, 784, 1047], spacing: 0.11, duration: 0.2, waveform: 'triangle' },
  finish: { notes: [392, 330], spacing: 0.12, duration: 0.16, waveform: 'sine' },
};

/** Generate short, quiet UI cues locally; no audio assets or background music are used. */
export function playSoundCue(cue: SoundCue, enabled: boolean): void {
  if (!enabled || typeof window === 'undefined' || !window.AudioContext) return;

  try {
    audioContext ??= new window.AudioContext();
    const context = audioContext;
    if (context.state === 'suspended') void context.resume().catch(() => undefined);
    const sequence = sequences[cue];
    const startAt = context.currentTime + 0.015;

    sequence.notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const noteStart = startAt + index * sequence.spacing;
      oscillator.type = sequence.waveform;
      oscillator.frequency.setValueAtTime(frequency, noteStart);
      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.025, noteStart + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + sequence.duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + sequence.duration + 0.02);
    });
  } catch {
    // Audio is an optional enhancement; unsupported devices remain fully playable.
  }
}
