<template>
  <!-- Staff Notebook prop -->
  <div
    v-if="propStyle === 'notebook'"
    class="bg-[#f4ecd8] text-stone-900 border-2 border-black p-4 shadow-[3px_3px_0_#000] relative font-serif"
  >
    <div class="absolute left-7 top-0 bottom-0 w-px bg-rose-400/50" aria-hidden="true"></div>
    <p class="text-[10px] font-mono uppercase tracking-widest text-stone-500 pl-6 mb-2">
      Staff Roster — Dr. Harrison
    </p>
    <div class="pl-6 space-y-1 text-sm font-bold leading-relaxed whitespace-pre-line">
      {{ text }}
    </div>
  </div>

  <!-- Torn Paper prop -->
  <div
    v-else-if="propStyle === 'paper'"
    class="bg-[#eee7d3] text-stone-900 border-2 border-dashed border-stone-700 p-4 shadow-[3px_3px_0_#000] -rotate-[0.6deg]"
  >
    <p class="text-[10px] font-mono uppercase tracking-widest text-stone-500 mb-2">
      Torn Scrap of Paper
    </p>
    <p class="text-sm font-mono font-bold leading-relaxed whitespace-pre-line">
      {{ text }}
    </p>
  </div>

  <!-- Periodic Reference Chart prop -->
  <div
    v-else-if="propStyle === 'chart'"
    class="bg-[#1b2a2f] text-amber-100 border-2 border-black p-4 shadow-[3px_3px_0_#000]"
  >
    <p class="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-400 mb-3">
      Highlighted Lab Elements
    </p>
    <div class="grid grid-cols-5 gap-1.5 mb-3">
      <div
        v-for="el in highlightedElements"
        :key="el.sym"
        class="border-2 border-amber-400/60 bg-slate-900/90 p-1.5 text-center"
      >
        <div class="text-[10px] font-mono text-amber-300 leading-none text-left">{{ el.num }}</div>
        <div class="text-lg font-black text-white leading-tight">{{ el.sym }}</div>
        <div class="text-[9px] text-slate-300 truncate">{{ el.name }}</div>
      </div>
    </div>
    <p class="text-xs text-amber-100/80 font-mono leading-relaxed">{{ text }}</p>
  </div>

  <!-- Microscope Eyepiece prop -->
  <div
    v-else-if="propStyle === 'microscope'"
    class="bg-slate-950 text-cyan-100 border-2 border-black p-4 shadow-[3px_3px_0_#000] flex flex-col sm:flex-row items-center gap-4"
  >
    <div class="w-28 h-28 shrink-0 rounded-full border-4 border-slate-700 bg-radial from-cyan-900 via-sky-950 to-black flex items-center justify-center relative overflow-hidden shadow-inner">
      <svg viewBox="0 0 100 100" class="w-full h-full">
        <circle cx="38" cy="42" r="16" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" stroke-width="1.5" />
        <circle cx="40" cy="40" r="5" fill="#0ea5e9" opacity="0.85" />
        <circle cx="65" cy="56" r="14" fill="rgba(56,189,248,0.18)" stroke="#7dd3fc" stroke-width="1.5" />
        <circle cx="63" cy="57" r="4.5" fill="#38bdf8" opacity="0.85" />
        <circle cx="46" cy="70" r="10" fill="rgba(56,189,248,0.15)" stroke="#38bdf8" stroke-width="1.2" />
        <circle cx="46" cy="70" r="3" fill="#0284c7" />
        <line x1="50" y1="8" x2="50" y2="92" stroke="rgba(255,255,255,0.14)" stroke-width="0.8" />
        <line x1="8" y1="50" x2="92" y2="50" stroke="rgba(255,255,255,0.14)" stroke-width="0.8" />
      </svg>
    </div>
    <p class="text-sm font-bold leading-relaxed whitespace-pre-line text-cyan-100/90">
      {{ text }}
    </p>
  </div>

  <!-- Field Journal prop -->
  <div
    v-else-if="propStyle === 'journal'"
    class="bg-[#231d19] text-[#efe5cf] border-2 border-black p-4 shadow-[3px_3px_0_#000] font-serif"
  >
    <div class="flex items-center justify-between border-b border-amber-700/40 pb-1.5 mb-2.5">
      <span class="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-400">
        Field Journal — Final Entry
      </span>
      <span class="text-[10px] font-mono text-rose-400">3 HRS AGO</span>
    </div>
    <p class="text-sm leading-relaxed whitespace-pre-line">{{ text }}</p>
  </div>

  <!-- Default atmospheric card -->
  <div v-else class="bg-neo-bg border-2 border-black p-3 sm:p-4">
    <p class="text-sm text-neo-text leading-relaxed whitespace-pre-line font-bold">{{ text }}</p>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import type { EscapeRoomNode } from '../../../types/shared.js';

export default defineComponent({
  name: 'PropClueCard',
  props: {
    propStyle: {
      type: String as PropType<EscapeRoomNode['propStyle']>,
      default: undefined,
    },
    text: {
      type: String,
      required: true,
    },
  },
  setup() {
    const highlightedElements = [
      { sym: 'H', num: 1, name: 'Hydrogen' },
      { sym: 'O', num: 8, name: 'Oxygen' },
      { sym: 'C', num: 6, name: 'Carbon' },
      { sym: 'K', num: 19, name: 'Potassium' },
      { sym: 'Fe', num: 26, name: 'Iron' },
    ];
    return { highlightedElements };
  },
});
</script>
