<template>
  <section aria-label="Choose a game" aria-roledescription="carousel"
    @keydown.left.prevent="step(-1)" @keydown.right.prevent="step(1)">
    <div ref="stage" class="stage" @touchstart.passive="startSwipe" @touchend.passive="finishSwipe">
      <GameCard v-for="(game, index) in games" :key="game.id" :game="game" :inert="index !== currentIndex"
        variant="carousel" @select-game="emit('select-game', $event)" />
    </div>
    <div v-if="games.length > 1" class="controls">
      <button aria-label="Previous game" @click="step(-1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>
      </button>
      <div ref="strip" class="strip" :style="{ '--games': games.length, '--slots': slots }"
        @touchstart.passive="startSwipe" @touchend.passive="finishSwipe">
        <div class="track" :style="{ transform: `translateX(${-100 * first / slots}%)` }">
          <div v-for="(game, index) in games" :key="game.id" class="slot"
            :inert="index < first || index >= first + slots">
            <button :title="game.name" :aria-label="game.name" :aria-current="index === currentIndex ? 'true' : undefined"
              :tabindex="index === currentIndex ? 0 : -1" @click="select(index)">
              <GameArt :id="game.id" />
            </button>
          </div>
        </div>
      </div>
      <button aria-label="Next game" @click="step(1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
      </button>
    </div>
    <span class="sr-only" role="status">{{ games[currentIndex].name }}, {{ currentIndex + 1 }} of {{ games.length }}</span>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { MenuGame } from '../../types/shared.js';
import GameArt from './GameArt.vue';
import GameCard from './GameCard.vue';

const props = defineProps<{ games: MenuGame[] }>();
const emit = defineEmits<{ 'select-game': [id: string] }>();
const currentIndex = ref(0);
const stage = ref<HTMLElement>();
const strip = ref<HTMLElement>();
let touchStart: Touch | undefined;

const capacity = ref(1);
const slots = computed(() => Math.min(capacity.value, props.games.length));
const first = computed(() => {
  const centered = currentIndex.value - Math.floor(slots.value / 2);
  return Math.max(0, Math.min(centered, props.games.length - slots.value));
});

watch(strip, (row, _, onCleanup) => {
  if (!row) return;
  const observer = new ResizeObserver(([entry]) => {
    // Each slot needs a 62px thumbnail and room for its 5px selection ring.
    capacity.value = Math.max(1, Math.floor(entry.contentRect.width / 72));
  });
  observer.observe(row);
  onCleanup(() => observer.disconnect());
});

watch(() => props.games, (games, previous) => {
  const id = previous[currentIndex.value]?.id;
  select(Math.max(0, games.findIndex((game) => game.id === id)));
});

async function select(index: number) {
  const focusCard = stage.value?.contains(document.activeElement);
  const focusThumbnail = strip.value?.contains(document.activeElement);
  currentIndex.value = index;
  await nextTick();
  if (focusCard) stage.value?.querySelector<HTMLButtonElement>('button:not([inert])')?.focus({ preventScroll: true });
  if (focusThumbnail) strip.value?.querySelector<HTMLButtonElement>('button[aria-current]')?.focus({ preventScroll: true });
}

function step(direction: number) {
  const count = props.games.length;
  select((currentIndex.value + direction + count) % count);
}

function startSwipe(event: TouchEvent) {
  touchStart = event.touches.length === 1 ? event.touches[0] : undefined;
}

function finishSwipe(event: TouchEvent) {
  if (!touchStart) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touchStart.clientX;
  const dy = end.clientY - touchStart.clientY;
  touchStart = undefined;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
}
</script>

<style scoped>
/* Overlap the cards so the longest description sets a steady height for navigation. */
.stage { display: grid; touch-action: pan-y pinch-zoom; }
.stage > button { grid-area: 1 / 1; min-width: 0; }
.stage > button[inert] { visibility: hidden; }
.controls { display: flex; align-items: center; justify-content: center; gap: 10px; margin-top: 18px; }
.controls button {
  flex: none;
  cursor: pointer;
  border: 2px solid var(--ink);
  border-radius: 9px;
  overflow: hidden;
  background: var(--paper);
}
.controls > button {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  box-shadow: 3px 3px #181527;
}
.controls > button:hover { background: var(--gold); color: #181527; }
.controls > button:active { transform: translate(2px, 2px); box-shadow: none; }
.controls > button svg { width: 24px; fill: none; stroke: currentColor; stroke-width: 3; }
.strip {
  flex: 1;
  min-width: 0;
  max-width: calc(var(--games) * 76px);
  overflow: clip;
  touch-action: pan-y pinch-zoom;
}
.track { display: flex; padding-block: 10px; }
.slot {
  flex: 0 0 calc(100% / var(--slots));
  display: grid;
  place-items: center;
}
.strip button { width: 62px; }
.strip .art { aspect-ratio: 1.45; }
.strip button[aria-current] { box-shadow: 0 0 0 3px var(--gold), 0 0 0 5px var(--ink); }
.controls button:focus-visible { outline: 3px solid #9261fa; outline-offset: 5px; }
.strip button:focus-visible { outline-offset: -4px; }
@media (hover: hover) {
  .strip button:hover { translate: 0 -3px; }
}
@media (prefers-reduced-motion: no-preference) {
  .track { transition: transform .24s ease-out; }
  .strip button { transition: translate .16s; }
}
</style>
