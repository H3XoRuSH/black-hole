import { ref, watch } from 'vue';

const LS_KEY = 'bingo-speech-muted';

const muted = ref(localStorage.getItem(LS_KEY) === 'true');
const isCoarsePointer = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
const unlocked = ref(!isCoarsePointer);
let speakDelayTimer: ReturnType<typeof setTimeout> | null = null;

watch(muted, (val) => {
  localStorage.setItem(LS_KEY, String(val));
  if (val) {
    if (speakDelayTimer) {
      clearTimeout(speakDelayTimer);
      speakDelayTimer = null;
    }
    window.speechSynthesis?.cancel();
  }
});

let preferredVoice: SpeechSynthesisVoice | null = null;

function loadPreferredVoice() {
  const voices = window.speechSynthesis?.getVoices();
  if (voices && voices.length > 0) {
    preferredVoice = voices.find((v) => v.name.includes('Zira'))
      ?? voices.find((v) => v.lang.startsWith('en') && v.localService)
      ?? voices.find((v) => v.lang.startsWith('en'))
      ?? null;
  }
}

loadPreferredVoice();
if (window.speechSynthesis) {
  window.speechSynthesis.onvoiceschanged = loadPreferredVoice;
}

export function useSpeech() {
  function unlockSpeech() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      const primer = new SpeechSynthesisUtterance(' ');
      primer.volume = 0;
      primer.rate = 10;
      window.speechSynthesis.speak(primer);
      unlocked.value = true;
    } catch {
      // ignore unlock errors
    }
  }

  function speak(text: string) {
    if (muted.value || typeof window === 'undefined' || !window.speechSynthesis) return;

    if (speakDelayTimer) {
      clearTimeout(speakDelayTimer);
      speakDelayTimer = null;
    }

    const doSpeak = () => {
      if (muted.value || !window.speechSynthesis) return;
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      const utterance = new SpeechSynthesisUtterance(text);
      if (preferredVoice) utterance.voice = preferredVoice;
      utterance.rate = 0.85;
      utterance.volume = 1;
      utterance.pitch = 1;
      window.speechSynthesis.speak(utterance);
    };

    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
      speakDelayTimer = setTimeout(doSpeak, 50);
    } else {
      doSpeak();
    }
  }

  function toggleMute() {
    muted.value = !muted.value;
    if (!muted.value) {
      unlockSpeech();
    }
  }

  return { muted, unlocked, speak, toggleMute, unlockSpeech };
}
