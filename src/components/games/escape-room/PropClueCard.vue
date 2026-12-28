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

  <!-- Torn Paper / Printed Slip prop -->
  <div
    v-else-if="propStyle === 'paper'"
    class="bg-[#eee7d3] text-stone-900 border-2 border-dashed border-stone-700 p-4 shadow-[3px_3px_0_#000] -rotate-[0.6deg]"
  >
    <p class="text-[10px] font-mono uppercase tracking-widest text-stone-600 font-bold border-b border-stone-500/30 pb-1.5 mb-2.5">
      {{ title || 'Torn Scrap of Paper' }}
    </p>
    <template v-for="(block, idx) in paperBlocks" :key="idx">
      <pre
        v-if="block.isTable"
        class="text-xs sm:text-sm font-mono font-bold bg-stone-900/[0.06] border border-stone-600/35 px-3 py-2 my-2 overflow-x-auto leading-relaxed"
      >{{ block.content }}</pre>
      <p
        v-else
        class="text-sm font-mono font-bold leading-relaxed whitespace-pre-line mb-2 last:mb-0"
      >{{ block.content }}</p>
    </template>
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

  <!-- Engraved Plaque / Carved Stone Tablet prop -->
  <div
    v-else-if="propStyle === 'plaque'"
    class="bg-[#1b221e] text-[#eae0ca] border-2 border-black p-4 shadow-[3px_3px_0_#000] relative"
  >
    <span class="pointer-events-none absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-amber-600/70 border border-black" aria-hidden="true"></span>
    <span class="pointer-events-none absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-amber-600/70 border border-black" aria-hidden="true"></span>
    <span class="pointer-events-none absolute bottom-2 left-2 w-1.5 h-1.5 rounded-full bg-amber-600/70 border border-black" aria-hidden="true"></span>
    <span class="pointer-events-none absolute bottom-2 right-2 w-1.5 h-1.5 rounded-full bg-amber-600/70 border border-black" aria-hidden="true"></span>
    <div class="border border-amber-700/45 p-3">
      <p class="text-[10px] font-mono uppercase tracking-[0.22em] text-amber-400/90 text-center border-b border-amber-700/35 pb-1.5 mb-2.5">
        {{ title || 'Inscribed Plaque' }}
      </p>
      <template v-for="(block, idx) in plaqueBlocks" :key="idx">
        <pre
          v-if="block.isGrid"
          class="text-xs sm:text-sm font-mono font-bold text-amber-200 bg-black/35 border border-amber-700/40 p-2.5 my-2 overflow-x-auto leading-snug"
        >{{ block.content }}</pre>
        <p
          v-else
          class="text-sm font-serif leading-relaxed whitespace-pre-line text-[#eae0ca] mb-2 last:mb-0"
        >{{ block.content }}</p>
      </template>
    </div>
  </div>

  <!-- Wax-Sealed Parchment Scroll prop -->
  <div
    v-else-if="propStyle === 'scroll'"
    class="bg-[#f1e4c6] text-stone-900 border-2 border-black p-4 shadow-[3px_3px_0_#000] font-serif relative"
  >
    <div class="flex items-center justify-between border-b border-stone-700/30 pb-2 mb-3">
      <span class="text-[10px] font-mono uppercase tracking-[0.2em] text-stone-700 font-bold">
        {{ title || 'Sealed Scroll' }}
      </span>
      <span class="w-5 h-5 rounded-full bg-rose-900 border border-black shadow-inner flex items-center justify-center text-[9px] text-amber-200 font-serif font-bold" aria-hidden="true">
        ✦
      </span>
    </div>
    <p class="text-sm leading-relaxed whitespace-pre-line font-semibold text-stone-900">
      {{ text }}
    </p>
  </div>

  <!-- Open Antique Tome prop -->
  <div
    v-else-if="propStyle === 'tome'"
    class="bg-[#3d1717] p-1.5 border-2 border-black shadow-[3px_3px_0_#000]"
  >
    <div class="bg-[#f5ebd6] text-stone-900 border border-stone-800 p-3.5 sm:p-4 relative font-serif">
      <div class="pointer-events-none absolute top-0 right-5 w-2.5 h-7 bg-rose-800 border-x border-b border-black" aria-hidden="true"></div>
      <p class="text-[10px] font-mono uppercase tracking-[0.18em] text-rose-900 font-bold mb-2 pr-8">
        {{ title || 'Open Volumes' }}
      </p>
      <p class="text-sm leading-relaxed whitespace-pre-line font-semibold text-stone-900">
        {{ text }}
      </p>
    </div>
  </div>

  <!-- Architectural Blueprint / Drafting Chart prop -->
  <div
    v-else-if="propStyle === 'blueprint'"
    class="bg-[#10253a] text-[#e6f1ff] border-2 border-black p-4 shadow-[3px_3px_0_#000] relative"
    style="background-image: linear-gradient(rgba(147,197,253,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(147,197,253,0.08) 1px, transparent 1px); background-size: 16px 16px;"
  >
    <div class="border border-sky-300/40 p-3 bg-[#0d1f31]/65">
      <div class="flex items-center justify-between border-b border-sky-300/35 pb-1.5 mb-2.5">
        <span class="text-[10px] font-mono uppercase tracking-[0.2em] text-sky-300 font-bold">
          {{ title || 'Architectural Plan' }}
        </span>
        <span class="text-[10px] font-mono text-sky-300/60">SCALE 1:1</span>
      </div>
      <template v-for="(block, idx) in diagramBlocks" :key="idx">
        <pre
          v-if="block.isGrid"
          class="text-xs sm:text-sm font-mono font-bold text-sky-100 bg-[#081523]/90 border border-sky-300/35 p-2.5 my-2 overflow-x-auto leading-snug"
        >{{ block.content }}</pre>
        <p
          v-else
          class="text-sm font-mono leading-relaxed whitespace-pre-line text-sky-50/95 mb-2 last:mb-0"
        >{{ block.content }}</p>
      </template>
    </div>
  </div>

  <!-- Chalk-Dusted Slate / Brick Mark prop -->
  <div
    v-else-if="propStyle === 'chalk'"
    class="bg-[#211e1d] text-[#f3eee4] border-2 border-black p-4 shadow-[3px_3px_0_#000] relative"
  >
    <div class="border border-dashed border-stone-500/70 p-3">
      <p class="text-[10px] font-mono uppercase tracking-[0.2em] text-stone-300/80 border-b border-stone-600/60 pb-1.5 mb-2.5">
        {{ title || 'Chalk Mark' }}
      </p>
      <p class="text-sm sm:text-base font-serif italic leading-relaxed whitespace-pre-line text-[#f6f1e7]">
        {{ text }}
      </p>
    </div>
  </div>

  <!-- Default atmospheric card -->
  <div v-else class="bg-neo-bg border-2 border-black p-3 sm:p-4">
    <p class="text-sm text-neo-text leading-relaxed whitespace-pre-line font-bold">{{ text }}</p>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, computed } from 'vue';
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
    title: {
      type: String,
      default: '',
    },
  },
  setup(props) {
    const highlightedElements = [
      { sym: 'H', num: 1, name: 'Hydrogen' },
      { sym: 'O', num: 8, name: 'Oxygen' },
      { sym: 'C', num: 6, name: 'Carbon' },
      { sym: 'K', num: 19, name: 'Potassium' },
      { sym: 'Fe', num: 26, name: 'Iron' },
    ];

    const plaqueBlocks = computed(() => {
      const lines = props.text.split('\n');
      const blocks: { isGrid: boolean; content: string }[] = [];
      for (const line of lines) {
        const isGrid = line.includes('|');
        const last = blocks[blocks.length - 1];
        if (last && last.isGrid === isGrid) {
          last.content += '\n' + line;
        } else {
          blocks.push({ isGrid, content: line });
        }
      }
      return blocks
        .map((b) => ({ isGrid: b.isGrid, content: b.isGrid ? b.content : b.content.trim() }))
        .filter((b) => b.content.length > 0);
    });

    const diagramBlocks = computed(() => {
      const lines = props.text.split('\n');
      const blocks: { isGrid: boolean; content: string }[] = [];
      for (const line of lines) {
        const trimmed = line.trim();
        const isGrid = line.includes('|') || line.includes('+--') || /^\s*v\s*$/.test(line) || (trimmed.startsWith('+') && trimmed.includes('HOUSE'));
        const last = blocks[blocks.length - 1];
        if (last && last.isGrid === isGrid) {
          last.content += '\n' + line;
        } else {
          blocks.push({ isGrid, content: line });
        }
      }
      return blocks
        .map((b) => ({ isGrid: b.isGrid, content: b.isGrid ? b.content : b.content.trim() }))
        .filter((b) => b.content.length > 0);
    });

    const paperBlocks = computed(() => {
      const lines = props.text.split('\n');
      const blocks: { isTable: boolean; content: string }[] = [];
      for (const line of lines) {
        const isTable = line.includes('|') || /\s{2,}/.test(line);
        const last = blocks[blocks.length - 1];
        if (last && last.isTable === isTable) {
          last.content += '\n' + line;
        } else {
          blocks.push({ isTable, content: line });
        }
      }
      return blocks
        .map((b) => ({ isTable: b.isTable, content: b.isTable ? b.content : b.content.trim() }))
        .filter((b) => b.content.trim().length > 0);
    });

    return { highlightedElements, paperBlocks, plaqueBlocks, diagramBlocks };
  },
});
</script>
