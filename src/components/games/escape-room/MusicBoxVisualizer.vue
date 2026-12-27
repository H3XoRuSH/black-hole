<template>
  <div class="w-full bg-[#1a1410] text-amber-100 border-2 border-black p-3 sm:p-4 shadow-[4px_4px_0_#000] select-none">
    <!-- Top brass header + strike pips -->
    <div class="flex items-center justify-between gap-2 mb-3">
      <div class="flex items-center gap-2 min-w-0">
        <span
          class="w-2 h-2 rounded-full shrink-0 transition-colors"
          :class="isPlaying ? 'bg-amber-400 animate-pulse' : 'bg-stone-600'"
        ></span>
        <span class="text-[10px] font-mono font-black uppercase tracking-[0.18em] text-amber-300 truncate">
          Brass Music Comb (C–B)
        </span>
      </div>
      <!-- Strike sequence indicator pips (never spoils letters) -->
      <div v-if="playableCount > 0" class="flex items-center gap-1.5 shrink-0" aria-label="Note strike progress">
        <span
          v-for="idx in playableCount"
          :key="idx"
          class="w-2.5 h-2.5 rounded-full border border-amber-500/70 transition-all duration-150"
          :class="idx === currentStrike
            ? 'bg-amber-400 scale-125 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
            : idx < currentStrike
              ? 'bg-amber-600/70'
              : 'bg-stone-900'"
        ></span>
      </div>
    </div>

    <!-- Cracked glass viewing window over pinned cylinder + vibrating brass comb -->
    <div class="relative bg-[#0f0c09] border-2 border-amber-900/80 p-3 pb-4 mb-3 overflow-hidden shadow-inner">
      <!-- Subtle cracked glass sheen -->
      <svg
        class="pointer-events-none absolute inset-0 w-full h-full opacity-20"
        viewBox="0 0 320 120"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M235 0 L212 36 L228 62 L205 120" stroke="#e7d9b9" stroke-width="1" fill="none" />
        <path d="M212 36 L252 48" stroke="#e7d9b9" stroke-width="0.7" fill="none" />
        <line x1="0" y1="18" x2="320" y2="18" stroke="#785a28" stroke-width="0.6" stroke-dasharray="4 4" />
      </svg>

      <!-- Spinning brass pin cylinder -->
      <div class="relative h-5 mb-2.5 bg-gradient-to-b from-amber-700 via-amber-400/90 to-amber-900 border border-black flex items-center justify-around overflow-hidden">
        <span
          v-for="tooth in teeth"
          :key="'pin-' + tooth.letter"
          class="w-1.5 h-1.5 rounded-full transition-transform duration-150"
          :class="activeTooth === tooth.letter
            ? 'bg-white scale-150 shadow-[0_0_8px_#fff]'
            : isPlaying
              ? 'bg-amber-950/80 translate-y-0.5'
              : 'bg-amber-950/60'"
        ></span>
      </div>

      <!-- 7 Etched Brass Comb Teeth (C D E F G A B, tapered left to right) -->
      <div class="grid grid-cols-7 gap-1.5 sm:gap-2 items-start">
        <button
          v-for="tooth in teeth"
          :key="tooth.letter"
          type="button"
          :disabled="isPlaying"
          @click="previewTooth(tooth.letter)"
          :style="{ height: `${tooth.heightPx}px` }"
          class="relative flex flex-col items-center justify-between pt-1.5 pb-2 border-2 border-black transition-all duration-100 cursor-pointer disabled:cursor-default touch-manipulation"
          :class="activeTooth === tooth.letter
            ? 'bg-gradient-to-b from-amber-200 via-amber-300 to-yellow-400 text-black shadow-[0_0_16px_rgba(251,191,36,0.95)] -translate-y-0.5 animate-comb-vibrate ring-2 ring-amber-200'
            : 'bg-gradient-to-b from-amber-800/90 via-amber-700/80 to-amber-950 text-amber-100 hover:from-amber-700 hover:to-amber-900'"
          :aria-label="`Comb tooth ${tooth.letter}`"
        >
          <!-- Pluck spark at top tip -->
          <span
            class="w-1.5 h-1.5 rounded-full transition-opacity duration-100"
            :class="activeTooth === tooth.letter ? 'bg-white opacity-100 shadow-[0_0_6px_#fff]' : 'bg-amber-300/30 opacity-40'"
          ></span>
          <!-- Etched note letter -->
          <span class="font-mono font-black text-sm sm:text-base leading-none">
            {{ tooth.letter }}
          </span>
        </button>
      </div>
    </div>

    <!-- Controls: Wind & Play + Audio Mute Toggle -->
    <div class="flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        @click="playSequence"
        :disabled="isPlaying"
        class="flex-1 min-w-[150px] bg-amber-500 hover:bg-amber-400 text-black font-mono font-black px-4 py-2.5 min-h-11 rounded-none border-2 border-black shadow-[2px_2px_0_#000] active:translate-y-[1px] transition-all cursor-pointer text-xs sm:text-sm flex items-center justify-center gap-2 uppercase tracking-wider disabled:opacity-60 disabled:cursor-not-allowed touch-manipulation"
      >
        <svg v-if="!isPlaying" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4">
          <path stroke-linecap="round" stroke-linejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        <span>{{ isPlaying ? `Playing (${currentStrike}/${playableCount})...` : 'Wind & Play Box' }}</span>
      </button>

      <button
        type="button"
        @click="toggleMute"
        class="px-3 py-2.5 min-w-11 min-h-11 rounded-none border-2 border-black font-mono font-black text-xs uppercase cursor-pointer flex items-center justify-center touch-manipulation transition-colors"
        :class="muted ? 'bg-stone-800 text-rose-300 border-rose-500/50' : 'bg-stone-800 text-amber-200 hover:bg-stone-700'"
        :title="muted ? 'Unmute Sound (visual comb still plays)' : 'Mute Sound'"
      >
        {{ muted ? 'Muted (Visual)' : 'Audio On' }}
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, computed, onBeforeUnmount, watch } from 'vue';
import type { SoundNote } from '../../../types/shared.js';
import { useAudioTones } from '../../../composables/useAudioTones.js';

const COMB_TEETH = [
  { letter: 'C', heightPx: 84 },
  { letter: 'D', heightPx: 79 },
  { letter: 'E', heightPx: 74 },
  { letter: 'F', heightPx: 69 },
  { letter: 'G', heightPx: 64 },
  { letter: 'A', heightPx: 59 },
  { letter: 'B', heightPx: 54 },
] as const;

export default defineComponent({
  name: 'MusicBoxVisualizer',
  props: {
    notes: {
      type: Array as PropType<SoundNote[]>,
      required: true,
    },
  },
  setup(props) {
    const { playNotes, stopSound, muted, toggleMute } = useAudioTones();
    const isPlaying = ref(false);
    const activeTooth = ref<string | null>(null);
    const currentStrike = ref(0);
    let timers: ReturnType<typeof setTimeout>[] = [];

    const playableCount = computed(() =>
      props.notes.filter((n) => !n.rest && !!n.pitch).length
    );

    function clearTimers() {
      for (const t of timers) clearTimeout(t);
      timers = [];
    }

    function stopVisuals() {
      clearTimers();
      isPlaying.value = false;
      activeTooth.value = null;
      currentStrike.value = 0;
    }

    function extractLetter(pitch: string): string | null {
      const m = pitch.trim().toUpperCase().match(/^([A-G])/);
      return m ? m[1] : null;
    }

    async function playSequence() {
      if (isPlaying.value || !props.notes.length) return;
      stopVisuals();
      isPlaying.value = true;

      if (!muted.value) {
        // Play synced calm sine tones; visual animation still runs even if audio is blocked/muted
        void playNotes(props.notes);
      }

      let elapsed = 0;
      let strike = 0;
      for (const note of props.notes) {
        const dur = Math.max(80, note.dur || 300);
        const startAt = elapsed;
        if (!note.rest && note.pitch) {
          const letter = extractLetter(note.pitch);
          strike += 1;
          const strikeNum = strike;
          timers.push(setTimeout(() => {
            activeTooth.value = letter;
            currentStrike.value = strikeNum;
          }, startAt));
          timers.push(setTimeout(() => {
            if (activeTooth.value === letter) {
              activeTooth.value = null;
            }
          }, startAt + Math.max(60, dur - 45)));
        } else {
          timers.push(setTimeout(() => {
            activeTooth.value = null;
          }, startAt));
        }
        elapsed += dur;
      }

      timers.push(setTimeout(() => {
        stopVisuals();
      }, elapsed + 120));
    }

    function previewTooth(letter: string) {
      if (isPlaying.value) return;
      clearTimers();
      activeTooth.value = letter;
      if (!muted.value) {
        void playNotes([{ pitch: `${letter}4`, dur: 260, rest: false }]);
      }
      timers.push(setTimeout(() => {
        if (activeTooth.value === letter) {
          activeTooth.value = null;
        }
      }, 260));
    }

    watch(
      () => props.notes,
      () => {
        stopVisuals();
        stopSound();
      }
    );

    onBeforeUnmount(() => {
      stopVisuals();
      stopSound();
    });

    return {
      teeth: COMB_TEETH,
      isPlaying,
      activeTooth,
      currentStrike,
      playableCount,
      muted,
      toggleMute,
      playSequence,
      previewTooth,
    };
  },
});
</script>

<style scoped>
@keyframes comb-vibrate {
  0%, 100% { transform: translateX(0) translateY(-2px); }
  20% { transform: translateX(-2px) translateY(-2px); }
  40% { transform: translateX(2px) translateY(-2px); }
  60% { transform: translateX(-1.5px) translateY(-2px); }
  80% { transform: translateX(1.5px) translateY(-2px); }
}
.animate-comb-vibrate {
  animation: comb-vibrate 0.14s linear infinite;
}
</style>
