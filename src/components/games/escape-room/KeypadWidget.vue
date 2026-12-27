<template>
  <div
    class="rounded-none border-2 border-black p-3 sm:p-4 select-none transition-transform"
    :class="[containerClass, { 'animate-shake': shaking }]"
  >
    <!-- Header label & LED indicator -->
    <div class="flex items-center justify-between mb-2.5">
      <span class="text-[10px] font-mono font-black uppercase tracking-[0.2em]" :class="labelClass">
        {{ config.displayLabel || 'SECURITY KEYPAD' }}
      </span>
      <span class="flex items-center gap-1.5">
        <span
          class="w-2.5 h-2.5 rounded-full border border-black/60 transition-colors"
          :class="ledClass"
        ></span>
        <span class="text-[9px] font-mono uppercase tracking-wider opacity-70" :class="labelClass">
          {{ shaking ? 'ERR' : 'READY' }}
        </span>
      </span>
    </div>

    <!-- LED Display Screen -->
    <div
      class="w-full px-3 py-2.5 mb-3 border-2 border-black font-mono text-center tracking-[0.35em] text-xl sm:text-2xl font-black flex items-center justify-center min-h-[52px] shadow-inner"
      :class="screenClass"
      aria-live="polite"
    >
      <template v-if="config.maxLength && config.maxLength <= 8">
        <span
          v-for="idx in config.maxLength"
          :key="idx"
          class="inline-flex items-center justify-center w-7 sm:w-8 border-b-2 mx-0.5 leading-none pb-0.5"
          :class="digits[idx - 1] ? 'border-current' : 'border-current/30 opacity-40'"
        >
          {{ digits[idx - 1] || '•' }}
        </span>
      </template>
      <span v-else>{{ digits || '—' }}</span>
    </div>

    <!-- 3x4 Physical Key Grid -->
    <div class="grid grid-cols-3 gap-2 mb-2.5">
      <button
        v-for="key in keys"
        :key="key"
        type="button"
        :disabled="disabled"
        @click="pressKey(key)"
        class="relative h-12 sm:h-11 font-mono font-black text-base sm:text-lg border-2 border-black transition-all duration-75 cursor-pointer active:translate-y-[2px] active:shadow-none touch-manipulation flex items-center justify-center overflow-hidden disabled:opacity-50"
        :class="keyButtonClass(key)"
        :aria-label="key === 'CLR' ? 'Clear' : key === 'DEL' ? 'Backspace' : `Digit ${key}`"
      >
        <!-- Subtle worn fingerprint/polish sheen for worn keys -->
        <span
          v-if="isWorn(key)"
          class="pointer-events-none absolute inset-1 rounded-full bg-amber-100/25 ring-1 ring-amber-200/35"
          aria-hidden="true"
        ></span>
        <span class="relative z-10" :class="{ 'opacity-80': isWorn(key) }">
          {{ key === 'DEL' ? '⌫' : key }}
        </span>
      </button>
    </div>

    <!-- Submit Bar -->
    <button
      type="button"
      :disabled="disabled || !digits.length"
      @click="handleSubmit"
      class="w-full py-2.5 min-h-11 font-mono font-black text-sm uppercase tracking-[0.2em] border-2 border-black transition-all duration-100 cursor-pointer active:translate-y-[2px] touch-manipulation disabled:opacity-40 disabled:cursor-not-allowed"
      :class="submitClass"
    >
      ENTER CODE
    </button>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, computed, onMounted, onUnmounted, watch } from 'vue';
import type { EscapeRoomWidgetConfig } from '../../../types/shared.js';
import { useAudioTones } from '../../../composables/useAudioTones.js';

type KeypadConfig = Extract<EscapeRoomWidgetConfig, { type: 'keypad' }>;

export default defineComponent({
  name: 'KeypadWidget',
  props: {
    config: {
      type: Object as PropType<KeypadConfig>,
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
    const digits = ref('');
    const shaking = ref(false);
    const { playClick, playError } = useAudioTones();
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'DEL'];

    const maxLen = computed(() => props.config.maxLength || 10);

    function isWorn(key: string): boolean {
      return !!props.config.wornKeys?.includes(key);
    }

    function pressKey(key: string) {
      if (props.disabled) return;
      playClick();
      if (key === 'CLR') {
        digits.value = '';
        return;
      }
      if (key === 'DEL') {
        digits.value = digits.value.slice(0, -1);
        return;
      }
      if (digits.value.length < maxLen.value) {
        digits.value += key;
      }
    }

    function handleSubmit() {
      if (props.disabled || !digits.value.length) return;
      playClick();
      emit('submit', digits.value);
    }

    function onKeyDown(e: KeyboardEvent) {
      if (props.disabled) return;
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        pressKey(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        pressKey('DEL');
      } else if (e.key === 'Escape') {
        digits.value = '';
      } else if (e.key === 'Enter' && digits.value.length > 0) {
        e.preventDefault();
        handleSubmit();
      }
    }

    watch(
      () => props.wrongAttempts,
      (next, prev) => {
        if (next > (prev || 0)) {
          playError();
          shaking.value = true;
          digits.value = '';
          setTimeout(() => {
            shaking.value = false;
          }, 480);
        }
      }
    );

    onMounted(() => {
      window.addEventListener('keydown', onKeyDown);
    });

    onUnmounted(() => {
      window.removeEventListener('keydown', onKeyDown);
    });

    const styleVariant = computed(() => props.config.style || 'industrial');

    const containerClass = computed(() => {
      switch (styleVariant.value) {
        case 'terminal':
          return 'bg-slate-900 text-emerald-300 shadow-[4px_4px_0_#000]';
        case 'tablet':
          return 'bg-zinc-900 text-amber-200 shadow-[4px_4px_0_#000]';
        case 'steel':
          return 'bg-slate-800 text-cyan-100 shadow-[4px_4px_0_#000]';
        default:
          return 'bg-stone-800 text-stone-200 shadow-[4px_4px_0_#000]';
      }
    });

    const labelClass = computed(() => {
      switch (styleVariant.value) {
        case 'terminal':
          return 'text-emerald-400';
        case 'tablet':
          return 'text-amber-400';
        case 'steel':
          return 'text-cyan-300';
        default:
          return 'text-stone-300';
      }
    });

    const screenClass = computed(() => {
      if (shaking.value) return 'bg-rose-950 text-rose-400';
      switch (styleVariant.value) {
        case 'terminal':
          return 'bg-emerald-950/90 text-emerald-300';
        case 'tablet':
          return 'bg-amber-950/80 text-amber-300';
        case 'steel':
          return 'bg-cyan-950/90 text-cyan-200';
        default:
          return 'bg-zinc-950 text-red-400';
      }
    });

    const ledClass = computed(() => {
      if (shaking.value) return 'bg-rose-500 shadow-[0_0_8px_#f43f5e]';
      return digits.value.length > 0
        ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
        : 'bg-emerald-500 shadow-[0_0_6px_#10b981]';
    });

    function keyButtonClass(key: string): string {
      if (key === 'CLR' || key === 'DEL') {
        return 'bg-stone-700 hover:bg-stone-600 text-stone-300 text-xs shadow-[0_3px_0_#111]';
      }
      if (isWorn(key)) {
        return 'bg-stone-500 hover:bg-stone-400 text-stone-100 shadow-[0_3px_0_#111]';
      }
      return 'bg-stone-600 hover:bg-stone-500 text-stone-100 shadow-[0_3px_0_#111]';
    }

    const submitClass = computed(() => {
      switch (styleVariant.value) {
        case 'terminal':
          return 'bg-emerald-600 hover:bg-emerald-500 text-black shadow-[0_3px_0_#000]';
        case 'tablet':
          return 'bg-amber-500 hover:bg-amber-400 text-black shadow-[0_3px_0_#000]';
        case 'steel':
          return 'bg-cyan-500 hover:bg-cyan-400 text-black shadow-[0_3px_0_#000]';
        default:
          return 'bg-amber-600 hover:bg-amber-500 text-white shadow-[0_3px_0_#000]';
      }
    });

    return {
      digits,
      shaking,
      keys,
      isWorn,
      pressKey,
      handleSubmit,
      containerClass,
      labelClass,
      screenClass,
      ledClass,
      keyButtonClass,
      submitClass,
    };
  },
});
</script>

<style scoped>
@keyframes keypad-shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(4px); }
}
.animate-shake {
  animation: keypad-shake 0.42s ease-in-out;
}
</style>
