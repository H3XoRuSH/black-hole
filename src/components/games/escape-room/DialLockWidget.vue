<template>
  <div
    class="rounded-none border-2 border-black p-3 sm:p-4 select-none transition-transform"
    :class="[containerClass, { 'animate-shake': shaking }]"
  >
    <div class="flex items-center justify-between mb-3">
      <span class="text-[10px] font-mono font-black uppercase tracking-[0.2em]" :class="labelClass">
        {{ config.mode === 'letters' ? 'WORD TUMBLER LOCK' : 'COMBINATION DIAL' }}
      </span>
      <span class="text-[10px] font-mono uppercase tracking-wider opacity-70" :class="labelClass">
        {{ currentValue }}
      </span>
    </div>

    <!-- Rotating Tumbler Wheels -->
    <div class="flex items-center justify-center mb-4" :class="indices.length >= 6 ? 'gap-1 sm:gap-2' : 'gap-2 sm:gap-3'">
      <div
        v-for="(idx, pos) in indices"
        :key="pos"
        class="flex flex-col items-center"
        @wheel.prevent="onWheel(pos, $event)"
      >
        <button
          type="button"
          :disabled="disabled"
          @click="step(pos, -1)"
          class="h-9 border-2 border-black flex items-center justify-center cursor-pointer active:translate-y-[1px] touch-manipulation transition-colors disabled:opacity-40"
          :class="[arrowClass, wheelWidthClass]"
          :aria-label="`Dial ${pos + 1} previous`"
        >
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" />
          </svg>
        </button>

        <!-- Cylindrical Drum Window -->
        <div
          class="border-x-2 border-black flex flex-col items-center justify-center py-1 relative overflow-hidden"
          :class="[drumClass, wheelWidthClass]"
        >
          <span class="text-[11px] font-mono opacity-30 leading-none select-none">
            {{ glyphAt(idx - 1) }}
          </span>
          <span
            class="font-mono font-black leading-tight py-0.5 tracking-wider"
            :class="indices.length >= 6 ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'"
          >
            {{ glyphAt(idx) }}
          </span>
          <span class="text-[11px] font-mono opacity-30 leading-none select-none">
            {{ glyphAt(idx + 1) }}
          </span>
          <!-- Alignment notches -->
          <span class="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-1 bg-amber-500"></span>
          <span class="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1 bg-amber-500"></span>
        </div>

        <button
          type="button"
          :disabled="disabled"
          @click="step(pos, 1)"
          class="h-9 border-2 border-black flex items-center justify-center cursor-pointer active:translate-y-[1px] touch-manipulation transition-colors disabled:opacity-40"
          :class="[arrowClass, wheelWidthClass]"
          :aria-label="`Dial ${pos + 1} next`"
        >
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>
    </div>

    <button
      type="button"
      :disabled="disabled"
      @click="handleSubmit"
      class="w-full py-2.5 min-h-11 font-mono font-black text-sm uppercase tracking-[0.2em] border-2 border-black transition-all duration-100 cursor-pointer active:translate-y-[2px] touch-manipulation disabled:opacity-40"
      :class="submitClass"
    >
      PULL LATCH
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, computed, watch } from 'vue';
import type { EscapeRoomWidgetConfig } from '../../../types/shared.js';
import { useAudioTones } from '../../../composables/useAudioTones.js';

type DialConfig = Extract<EscapeRoomWidgetConfig, { type: 'dial' }>;

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default defineComponent({
  name: 'DialLockWidget',
  props: {
    config: {
      type: Object as PropType<DialConfig>,
      required: true,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    wrongAttempts: {
      type: Number,
      default: 0,
    },
  },
  emits: ['submit'],
  setup(props, { emit }) {
    const { playClick, playError } = useAudioTones();
    const shaking = ref(false);

    const alphabet = computed(() => (props.config.mode === 'letters' ? LETTERS : DIGITS));
    const indices = ref<number[]>(Array.from({ length: props.config.length || 3 }, () => 0));

    watch(
      () => props.config.length,
      (len) => {
        indices.value = Array.from({ length: len || 3 }, () => 0);
      }
    );

    function glyphAt(rawIndex: number): string {
      const len = alphabet.value.length;
      const wrapped = ((rawIndex % len) + len) % len;
      return alphabet.value[wrapped];
    }

    function step(pos: number, delta: number) {
      if (props.disabled) return;
      playClick();
      const len = alphabet.value.length;
      indices.value[pos] = ((indices.value[pos] + delta) % len + len) % len;
    }

    function onWheel(pos: number, e: WheelEvent) {
      step(pos, e.deltaY > 0 ? 1 : -1);
    }

    const currentValue = computed(() =>
      indices.value.map((idx) => glyphAt(idx)).join('')
    );

    function handleSubmit() {
      if (props.disabled) return;
      playClick();
      emit('submit', currentValue.value);
    }

    watch(
      () => props.wrongAttempts,
      (next, prev) => {
        if (next > (prev || 0)) {
          playError();
          shaking.value = true;
          setTimeout(() => {
            shaking.value = false;
          }, 480);
        }
      }
    );

    const isBrass = computed(() => (props.config.style || 'brass') === 'brass');
    const containerClass = computed(() =>
      isBrass.value
        ? 'bg-stone-900 text-amber-200 shadow-[4px_4px_0_#000]'
        : 'bg-slate-800 text-slate-100 shadow-[4px_4px_0_#000]'
    );
    const labelClass = computed(() => (isBrass.value ? 'text-amber-400' : 'text-slate-300'));
    const arrowClass = computed(() =>
      isBrass.value
        ? 'bg-amber-900/70 hover:bg-amber-800 text-amber-200'
        : 'bg-slate-700 hover:bg-slate-600 text-slate-100'
    );
    const drumClass = computed(() =>
      isBrass.value
        ? 'bg-gradient-to-b from-amber-950 via-amber-100 to-amber-950 text-stone-950'
        : 'bg-gradient-to-b from-slate-900 via-slate-100 to-slate-900 text-slate-950'
    );
    const submitClass = computed(() =>
      isBrass.value
        ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-[0_3px_0_#000]'
        : 'bg-slate-200 hover:bg-white text-black shadow-[0_3px_0_#000]'
    );
    const wheelWidthClass = computed(() =>
      indices.value.length >= 6 ? 'w-10 sm:w-12' : 'w-12 sm:w-14'
    );

    return {
      indices,
      shaking,
      glyphAt,
      step,
      onWheel,
      currentValue,
      handleSubmit,
      containerClass,
      labelClass,
      arrowClass,
      drumClass,
      submitClass,
      wheelWidthClass,
    };
  },
});
</script>

<style scoped>
@keyframes dial-shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
}
.animate-shake {
  animation: dial-shake 0.42s ease-in-out;
}
</style>
