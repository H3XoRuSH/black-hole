<template>
  <section class="mb-4 bg-[#152522] text-amber-100 border-2 border-black p-3 text-center">
    <div class="flex justify-center gap-5" aria-hidden="true">
      <span
        v-for="(symbol, shape) in lamps"
        :key="shape"
        class="grid place-items-center rounded-full size-12 text-3xl border-2 border-amber-200/50 shadow-inner"
        :class="active?.shape === shape ? 'bg-amber-200 text-black ring-2 ring-white' : 'text-amber-100/60'"
      >{{ symbol }}</span>
    </div>
    <p role="status" class="my-3 font-serif">
      <template v-if="active"><span class="sr-only">{{ active.shape }} — </span>“{{ active.phrase }}”</template>
      <template v-else>Carrier silent</template>
    </p>
    <div class="flex justify-center gap-2 text-sm font-bold">
      <button class="min-h-11 px-3 bg-amber-100 text-black cursor-pointer" @click="active ? stop() : play(0)">
        {{ active ? 'Stop' : 'Play announcement' }}
      </button>
      <button class="min-h-11 px-3 border cursor-pointer" :aria-pressed="muted" @click="toggleMute">
        {{ muted ? 'Muted' : 'Audio on' }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import type { EscapeRoomNode } from '../../../types/shared.js';
import { useAudioTones } from '../../../composables/useAudioTones.js';

type Calls = NonNullable<EscapeRoomNode['announcement']>;
const props = defineProps<{ calls: Calls }>();
const lamps = { circle: '○', square: '□', triangle: '△' };
const active = ref<Calls[number]>();
const { muted, toggleMute, playNotes } = useAudioTones();
let next: number | undefined;
let speechTimer: number | undefined;
let voice: SpeechSynthesisUtterance | undefined;

function silence() {
  window.clearTimeout(speechTimer);
  if (voice) window.speechSynthesis.cancel();
  voice = undefined;
}

function stop() {
  silence();
  window.clearTimeout(next);
  active.value = undefined;
}

function play(index: number) {
  silence();
  const call = props.calls[index];
  active.value = call;
  if (!call) return;

  // The signal timing stays independent of voice availability and mute state.
  next = window.setTimeout(() => play(index + 1), 2500);
  if (muted.value) return;
  void playNotes([{ pitch: 'high', dur: 180, rest: false }]);
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  speechTimer = window.setTimeout(() => {
    voice = new SpeechSynthesisUtterance(call.phrase);
    voice.lang = 'en-GB';
    voice.rate = 0.85;
    voice.pitch = 0.8;
    voice.volume = index === props.calls.length - 1 ? 0.55 : 0.9;
    window.speechSynthesis.speak(voice);
  }, 300);
}

watch(muted, (value) => {
  if (value) silence();
});
onBeforeUnmount(stop);
</script>
