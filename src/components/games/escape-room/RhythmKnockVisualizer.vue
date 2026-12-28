<template>
  <div class="w-full bg-[#171618] text-amber-100 border-2 border-black p-3 sm:p-4 shadow-[4px_4px_0_#000] select-none">
    <!-- Top Acoustic Header -->
    <div class="flex items-center justify-between gap-2 mb-3">
      <div class="flex items-center gap-2 min-w-0">
        <span
          class="w-2 h-2 rounded-full shrink-0 transition-colors"
          :class="isKnockActive ? 'bg-amber-400 scale-125' : isPlaying ? 'bg-amber-500/50 animate-pulse' : 'bg-stone-600'"
        ></span>
        <span class="text-[10px] font-mono font-black uppercase tracking-[0.18em] text-amber-300 truncate">
          Wall Acoustic Resonator
        </span>
      </div>
      <span class="text-[10px] font-mono uppercase tracking-wider text-stone-400">
        {{ statusLabel }}
      </span>
    </div>

    <!-- Pulsing Knock Lamp & Shockwave Surface -->
    <div class="relative bg-[#0c0b0d] border-2 border-stone-700 h-28 mb-3 flex flex-col items-center justify-center overflow-hidden shadow-inner">
      <!-- Expanding shockwave ring on each beat -->
      <span
        v-if="isKnockActive"
        :key="pulseKey"
        class="pointer-events-none absolute w-14 h-14 rounded-full border-2 border-amber-400 animate-knock-ripple"
        aria-hidden="true"
      ></span>
      <span
        v-if="isKnockActive"
        :key="'outer-' + pulseKey"
        class="pointer-events-none absolute w-24 h-24 rounded-full border border-amber-300/50 animate-knock-ripple-slow"
        aria-hidden="true"
      ></span>

      <!-- Central Brass Acoustic Knock Lamp -->
      <div
        class="relative z-10 w-14 h-14 rounded-full border-2 border-black flex items-center justify-center transition-all duration-75"
        :class="isKnockActive
          ? 'bg-gradient-to-b from-amber-200 via-amber-400 to-amber-500 text-black scale-110 shadow-[0_0_24px_rgba(251,191,36,0.95)] ring-4 ring-amber-300/40'
          : isLongPause
            ? 'bg-stone-950 text-stone-600 scale-95 border-stone-700'
            : 'bg-stone-900 text-stone-400 border-stone-700'"
      >
        <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M8.464 15.536a5 5 0 010-7.072m-2.828 9.9a9 9 0 010-12.728M12 12h.01" />
        </svg>
      </div>

      <span
        class="relative z-10 mt-2 text-[10px] font-mono font-black uppercase tracking-[0.22em] transition-colors"
        :class="isKnockActive ? 'text-amber-300' : isLongPause ? 'text-stone-500' : 'text-stone-500'"
      >
        {{ isKnockActive ? 'KNOCK' : isLongPause ? '— SILENCE —' : isPlaying ? 'LISTENING...' : 'READY' }}
      </span>
    </div>

    <!-- Controls: Listen + Audio Mute Toggle -->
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
        <span>{{ isPlaying ? 'Knocking...' : 'Listen to Knocks' }}</span>
      </button>

      <button
        type="button"
        @click="toggleMute"
        class="px-3 py-2.5 min-w-11 min-h-11 rounded-none border-2 border-black font-mono font-black text-xs uppercase cursor-pointer flex items-center justify-center touch-manipulation transition-colors"
        :class="muted ? 'bg-stone-800 text-rose-300 border-rose-500/50' : 'bg-stone-800 text-amber-200 hover:bg-stone-700'"
        :title="muted ? 'Unmute Sound (visual knocks still flash)' : 'Mute Sound'"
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

export default defineComponent({
  name: 'RhythmKnockVisualizer',
  props: {
    notes: {
      type: Array as PropType<SoundNote[]>,
      required: true,
    },
  },
  setup(props) {
    const { playNotes, stopSound, muted, toggleMute } = useAudioTones();
    const isPlaying = ref(false);
    const isKnockActive = ref(false);
    const isLongPause = ref(false);
    const pulseKey = ref(0);
    let timers: ReturnType<typeof setTimeout>[] = [];

    const statusLabel = computed(() => {
      if (!isPlaying.value) return 'Count each group';
      if (isKnockActive.value) return 'Pulse';
      if (isLongPause.value) return 'Pause';
      return 'Listening';
    });

    function clearTimers() {
      for (const t of timers) clearTimeout(t);
      timers = [];
    }

    function stopVisuals() {
      clearTimers();
      isPlaying.value = false;
      isKnockActive.value = false;
      isLongPause.value = false;
    }

    async function playSequence() {
      if (isPlaying.value || !props.notes.length) return;
      stopVisuals();
      isPlaying.value = true;

      if (!muted.value) {
        void playNotes(props.notes);
      }

      let elapsed = 0;
      for (const note of props.notes) {
        const dur = Math.max(80, note.dur || 150);
        const startAt = elapsed;
        if (!note.rest) {
          timers.push(setTimeout(() => {
            isLongPause.value = false;
            isKnockActive.value = true;
            pulseKey.value += 1;
          }, startAt));
          timers.push(setTimeout(() => {
            isKnockActive.value = false;
          }, startAt + Math.max(80, dur - 25)));
        } else if (dur >= 400) {
          timers.push(setTimeout(() => {
            isKnockActive.value = false;
            isLongPause.value = true;
          }, startAt + 40));
          timers.push(setTimeout(() => {
            isLongPause.value = false;
          }, startAt + dur - 30));
        }
        elapsed += dur;
      }

      timers.push(setTimeout(() => {
        stopVisuals();
      }, elapsed + 160));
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
      isPlaying,
      isKnockActive,
      isLongPause,
      pulseKey,
      statusLabel,
      muted,
      toggleMute,
      playSequence,
    };
  },
});
</script>

<style scoped>
@keyframes knock-ripple {
  0% { transform: scale(0.95); opacity: 0.95; }
  100% { transform: scale(1.9); opacity: 0; }
}
.animate-knock-ripple {
  animation: knock-ripple 0.24s ease-out forwards;
}
.animate-knock-ripple-slow {
  animation: knock-ripple 0.32s ease-out forwards;
}
</style>
