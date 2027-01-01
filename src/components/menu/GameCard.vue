<template>
  <button class="game" :class="variant" :disabled="isAnyGameHosting"
    :title="game.description" @click="$emit('select-game', game.id)">
    <GameArt :id="game.id" />
    <span class="details">
      <strong>{{ game.name }}</strong>
      <span class="players">
        <svg width="16" viewBox="0 0 20 18" fill="currentColor" aria-hidden="true">
          <circle cx="7" cy="5" r="4"/><path d="M0 17a7 7 0 0 1 14 0zm13-7a6 6 0 0 1 7 7h-4q0-4-3-7M12 2a4 4 0 1 1 0 6q2-3 0-6"/>
        </svg>
        {{ game.maxPlayers === 1 ? 'Solo' : (game.minPlayers === game.maxPlayers ? game.maxPlayers : game.minPlayers + '\u2013' + game.maxPlayers) + ' players' }}
        <span v-if="game.tags?.includes('ai')">&middot; vs AI</span>
      </span>
      <span v-if="variant !== 'grid'" class="description">{{ game.description }}</span>
    </span>
    <span class="play">
      <template v-if="isHosting"><WaitingIndicator /></template>
      <template v-else>
        <span :class="{ 'sr-only': variant === 'grid' }">Play</span>
        <svg width="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3 1v14l12-7z"/></svg>
      </template>
    </span>
  </button>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import type { MenuGame } from '../../types/shared.js';
import GameArt from './GameArt.vue';
import WaitingIndicator from '../ui/WaitingIndicator.vue';

export default defineComponent({
  name: 'GameCard',
  components: { WaitingIndicator, GameArt },
  inject: {
    getHostingGameId: {
      from: 'getHostingGameId',
      default: () => () => '',
    },
  },
  props: {
    game: {
      type: Object as PropType<MenuGame>,
      required: true,
    },
    variant: {
      type: String as PropType<'carousel' | 'list' | 'grid'>,
      default: 'carousel',
    },
  },
  emits: ['select-game'],
  computed: {
    isHosting(): boolean {
      return this.getHostingGameId() === this.game.id;
    },
    isAnyGameHosting(): boolean {
      return this.getHostingGameId() !== '';
    },
  },
});
</script>

<style scoped>
.game {
  display: grid;
  grid-template-columns: 1fr auto;
  width: 100%;
  text-align: left;
  background: var(--paper);
  border: 3px solid var(--ink);
  box-shadow: 5px 5px #181527;
  border-radius: 14px;
  overflow: hidden;
  cursor: pointer;
  align-items: center;
  transition: transform .15s, box-shadow .15s;
}
.game:disabled { cursor: wait; }
.art { align-self: start; grid-column: 1/-1; border-bottom: 3px solid var(--ink); }
.details { display: grid; gap: 5px; padding: 15px 6px 15px 15px; }
strong {
  font: 800 20px/1.1 var(--font-display);
  font-stretch: 88%;
  letter-spacing: -.02em;
  text-wrap: balance;
}
.players, .play { display: flex; align-items: center; gap: 5px; font-weight: bold; }
.players { font-size: 13px; opacity: .8; }
.play {
  margin-right: 14px;
  height: 38px;
  min-width: 38px;
  justify-content: center;
  border: 2px solid;
  box-shadow: 2px 2px;
  border-radius: 8px;
  background: var(--gold);
  color: #181527;
}
.description { font-size: 15px; font-weight: 500; margin-top: 5px; }
.list { grid-template-columns: 24% 1fr auto; }
.list .art { grid-column: 1; height: 100%; border: 0; border-right: 3px solid var(--ink); }
.list .details { padding-right: 20px; }
.list .play { padding: 0 12px; }
.carousel {
  --space: clamp(24px, 3vw, 40px);
  grid-template-columns: 52% 1fr;
  grid-template-rows: 1fr auto;
}
.carousel .art {
  grid-area: 1 / 1 / 3 / 2;
  height: 100%;
  border: 0;
  border-right: 3px solid var(--ink);
}
.carousel .details { padding: var(--space) var(--space) 22px; gap: 10px; }
.carousel strong { font-size: clamp(32px, 3.5vw, 48px); line-height: 1; }
.carousel .players { font-size: 15px; }
.carousel .description { font-size: 16px; line-height: 1.5; }
.carousel .play {
  justify-self: start;
  margin: 0 var(--space) var(--space);
  height: 48px;
  padding: 0 34px;
  gap: 12px;
  font-size: 19px;
}
@keyframes reveal {
  from { opacity: .45; transform: translateY(8px); }
}
@media (prefers-reduced-motion: no-preference) {
  .carousel:not([inert]) .art :deep(.sprite) { animation: reveal .24s ease-out; }
}
@media (max-width: 760px) {
  .carousel { --space: 18px; grid-template-columns: 1fr; grid-template-rows: auto 1fr auto; }
  .carousel .art {
    grid-area: auto;
    height: auto;
    max-height: 240px;
    border: 0;
    border-bottom: 3px solid var(--ink);
  }
  .carousel .details { padding-bottom: 16px; gap: 6px; }
  .carousel .description { font-size: 15px; line-height: 1.4; }
  .carousel .play { justify-self: stretch; height: 44px; }
}
@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .game:enabled:hover { transform: translate(-2px,-3px); box-shadow: 7px 8px #181527; }
  .game:hover .play { background: #ffac59; }
}
.game:enabled:active { transform: translate(3px,3px); box-shadow: 2px 2px #181527; }
@media (max-width: 767px) {
  .list { grid-template-columns: 1fr auto; }
  .list .art { display: none; }
  .list .details { padding-right: 5px; }
  .list .play { padding: 0 6px; font-size: 13px; }

}
@media (max-width: 520px) {
  .grid { grid-template-columns: 1fr; grid-template-rows: auto 1fr; position: relative; }
  .grid .details { padding: 12px 8px; }
  .grid strong { font-size: 17px; }
  .grid .players { font-size: 12px; gap: 3px; }
  .grid .play { position: absolute; top: 6px; right: 6px; margin: 0; min-width: 24px; height: 24px; border-radius: 6px; }
  .play svg { width: 12px; }
}
</style>
