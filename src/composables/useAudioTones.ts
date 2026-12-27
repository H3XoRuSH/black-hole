import * as Tone from 'tone';
import { ref, watch } from 'vue';
import type { SoundNote } from '../types/shared.js';

const LS_KEY = 'audio-tones-muted';
const muted = ref(localStorage.getItem(LS_KEY) === 'true');

watch(muted, (val) => {
  localStorage.setItem(LS_KEY, String(val));
});

const PITCH_MAP: Record<string, string> = {
  C4: 'C4',
  D4: 'D4',
  E4: 'E4',
  F4: 'F4',
  G4: 'G4',
  A4: 'A4',
  B4: 'B4',
  C5: 'C5',
  low: 'A3',
  medium: 'A4',
  high: 'A5',
};

let synth: Tone.Synth | null = null;
let polySynth: Tone.PolySynth | null = null;
let currentTimeout: ReturnType<typeof setTimeout> | null = null;

function getSynth(): Tone.Synth | null {
  if (!synth && typeof window !== 'undefined') {
    synth = new Tone.Synth({
      volume: -8,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.015, decay: 0.1, sustain: 0.7, release: 0.08 },
    }).toDestination();
  }
  return synth;
}

function getPolySynth(): Tone.PolySynth | null {
  if (!polySynth && typeof window !== 'undefined') {
    polySynth = new Tone.PolySynth(Tone.Synth, {
      volume: -14,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.008, decay: 0.09, sustain: 0.15, release: 0.14 },
    }).toDestination();
  }
  return polySynth;
}

export function useAudioTones() {
  const isSoundPlaying = ref(false);

  async function ensureAudioStarted(): Promise<boolean> {
    try {
      if (typeof window !== 'undefined' && Tone.getContext().state !== 'running') {
        await Tone.start();
      }
      return true;
    } catch {
      return false;
    }
  }

  function stopSound() {
    if (currentTimeout) {
      clearTimeout(currentTimeout);
      currentTimeout = null;
    }
    if (synth) {
      try {
        synth.dispose();
      } catch {
        // ignore dispose errors
      }
      synth = null;
    }
    isSoundPlaying.value = false;
  }

  async function playNotes(notes: SoundNote[]): Promise<'played' | 'muted' | 'failed'> {
    if (muted.value) return 'muted';
    if (!notes || notes.length === 0) return 'failed';
    const started = await ensureAudioStarted();
    if (!started) return 'failed';
    stopSound();

    const s = getSynth();
    if (!s) return 'failed';

    isSoundPlaying.value = true;
    let timeOffset = 0;
    const now = Tone.now();

    for (const note of notes) {
      const durationSeconds = note.dur / 1000;
      if (!note.rest && note.pitch) {
        const pitchNotation = PITCH_MAP[note.pitch];
        if (pitchNotation) {
          s.triggerAttackRelease(pitchNotation, durationSeconds, now + timeOffset);
        }
      }
      timeOffset += durationSeconds;
    }

    const totalMs = timeOffset * 1000 + 100;
    currentTimeout = setTimeout(() => {
      isSoundPlaying.value = false;
      currentTimeout = null;
    }, totalMs);
    return 'played';
  }

  async function playClick() {
    if (muted.value) return;
    await ensureAudioStarted();
    const ps = getPolySynth();
    ps?.triggerAttackRelease('D4', '64n', undefined, 0.55);
  }

  async function playSuccess() {
    if (muted.value) return;
    await ensureAudioStarted();
    const ps = getPolySynth();
    const now = Tone.now();
    ps?.triggerAttackRelease('E4', '8n', now, 0.65);
    ps?.triggerAttackRelease('G4', '8n', now + 0.1, 0.65);
    ps?.triggerAttackRelease('B4', '4n', now + 0.2, 0.7);
  }

  async function playError() {
    if (muted.value) return;
    await ensureAudioStarted();
    const ps = getPolySynth();
    const now = Tone.now();
    ps?.triggerAttackRelease(['D3', 'Eb3'], '16n', now, 0.55);
  }

  function toggleMute() {
    muted.value = !muted.value;
  }

  return {
    muted,
    isSoundPlaying,
    playNotes,
    playClick,
    playSuccess,
    playError,
    stopSound,
    toggleMute,
  };
}
