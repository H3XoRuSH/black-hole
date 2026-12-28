<template>
  <div class="w-full bg-[#171514] text-amber-100 border-2 border-black p-3 sm:p-4 shadow-[4px_4px_0_#000] select-none">
    <!-- Top Brass Grille Header + Strike Pips -->
    <div class="flex items-center justify-between gap-2 mb-3">
      <div class="flex items-center gap-2 min-w-0">
        <span
          class="w-2 h-2 rounded-full shrink-0 transition-colors"
          :class="isPlaying ? 'bg-amber-400 animate-pulse' : 'bg-stone-600'"
        ></span>
        <span class="text-[10px] font-mono font-black uppercase tracking-[0.18em] text-amber-300 truncate">
          Three-Tier Chime Grille
        </span>
      </div>
      <!-- Strike sequence indicator pips (never spoils pitch order) -->
      <div v-if="playableCount > 0" class="flex items-center gap-1.5 shrink-0" aria-label="Tone progress">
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

    <!-- Three Vertically Stacked Height Panes behind Brass Bars -->
    <div class="relative bg-[#0d0c0b] border-2 border-amber-900/80 p-3 mb-3 overflow-hidden shadow-inner">
      <!-- Subtle vertical brass grille bars overlay -->
      <div
        class="pointer-events-none absolute inset-0 flex justify-evenly opacity-25"
        aria-hidden="true"
      >
        <span class="w-0.5 h-full bg-amber-600"></span>
        <span class="w-0.5 h-full bg-amber-600"></span>
        <span class="w-0.5 h-full bg-amber-600"></span>
        <span class="w-0.5 h-full bg-amber-600"></span>
      </div>

      <div class="relative z-10 flex flex-col gap-2">
        <button
          v-for="tier in tiers"
          :key="tier.pitch"
          type="button"
          :disabled="isPlaying"
          @click="previewTier(tier.pitch)"
          class="w-full h-11 px-3 border-2 border-black flex items-center justify-between transition-all duration-120 cursor-pointer disabled:cursor-default touch-manipulation"
          :class="activePitch === tier.pitch
            ? 'bg-gradient-to-r from-amber-300 via-amber-200 to-yellow-300 text-black shadow-[0_0_18px_rgba(251,191,36,0.95)] scale-[1.01] ring-2 ring-amber-200'
            : 'bg-gradient-to-r from-stone-900 via-stone-800/90 to-stone-900 text-amber-100/85 hover:from-stone-800 hover:to-stone-800'"
          :aria-label="`${tier.label} tone window`"
        >
          <span class="text-[11px] font-mono font-black uppercase tracking-[0.16em]">
            {{ tier.label }}
          </span>
          <!-- Visual height waveform bars -->
          <span class="flex items-end gap-1 h-5" aria-hidden="true">
            <span
              v-for="barIdx in 3"
              :key="barIdx"
              class="w-1.5 border border-black/40 transition-all duration-100"
              :style="{ height: `${6 + barIdx * 4}px` }"
              :class="barIdx <= tier.level
                ? (activePitch === tier.pitch ? 'bg-black' : 'bg-amber-400/75')
                : (activePitch === tier.pitch ? 'bg-black/20' : 'bg-stone-700/60')"
            ></span>
          </span>
        </button>
      </div>
    </div>

    <!-- Controls: Play Chime + Audio Mute Toggle -->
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
        <span>{{ isPlaying ? `Chiming (${currentStrike}/${playableCount})...` : 'Play Chime' }}</span>
      </button>

      <button
        type="button"
        @click="toggleMute"
        class="px-3 py-2.5 min-w-11 min-h-11 rounded-none border-2 border-black font-mono font-black text-xs uppercase cursor-pointer flex items-center justify-center touch-manipulation transition-colors"
        :class="muted ? 'bg-stone-800 text-rose-300 border-rose-500/50' : 'bg-stone-800 text-amber-200 hover:bg-stone-700'"
        :title="muted ? 'Unmute Sound (visual chime still plays)' : 'Mute Sound'"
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

const PITCH_TIERS = [
  { pitch: 'high', label: 'High Tier', level: 3 },
  { pitch: 'medium', label: 'Middle Tier', level: 2 },
  { pitch: 'low', label: 'Low Tier', level: 1 },
] as const;

export default defineComponent({
  name: 'PitchSequenceVisualizer',
  props: {
    notes: {
      type: Array as PropType<SoundNote[]>,
      required: true,
    },
  },
  setup(props) {
    const { playNotes, stopSound, muted, toggleMute } = useAudioTones();
    const isPlaying = ref(false);
    const activePitch = ref<string | null>(null);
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
      activePitch.value = null;
      currentStrike.value = 0;
    }

    async function playSequence() {
      if (isPlaying.value || !props.notes.length) return;
      stopVisuals();
      isPlaying.value = true;

      if (!muted.value) {
        void playNotes(props.notes);
      }

      let elapsed = 0;
      let strike = 0;
      for (const note of props.notes) {
        const dur = Math.max(80, note.dur || 300);
        const startAt = elapsed;
        if (!note.rest && note.pitch) {
          const pitchKey = note.pitch.trim().toLowerCase();
          strike += 1;
          const strikeNum = strike;
          timers.push(setTimeout(() => {
            activePitch.value = pitchKey;
            currentStrike.value = strikeNum;
          }, startAt));
          timers.push(setTimeout(() => {
            if (activePitch.value === pitchKey) {
              activePitch.value = null;
            }
          }, startAt + Math.max(60, dur - 45)));
        } else {
          timers.push(setTimeout(() => {
            activePitch.value = null;
          }, startAt));
        }
        elapsed += dur;
      }

      timers.push(setTimeout(() => {
        stopVisuals();
      }, elapsed + 120));
    }

    function previewTier(pitch: string) {
      if (isPlaying.value) return;
      clearTimers();
      activePitch.value = pitch;
      if (!muted.value) {
        void playNotes([{ pitch, dur: 280, rest: false }]);
      }
      timers.push(setTimeout(() => {
        if (activePitch.value === pitch) {
          activePitch.value = null;
        }
      }, 280));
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
      tiers: PITCH_TIERS,
      isPlaying,
      activePitch,
      currentStrike,
      playableCount,
      muted,
      toggleMute,
      playSequence,
      previewTier,
    };
  },
});
</script>
