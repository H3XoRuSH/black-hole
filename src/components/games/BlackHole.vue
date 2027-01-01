<template>
  <div v-if="roomKey && player && gameState.players.length" :class="{ playing: !gameOver }" class="black-hole grow shrink-0 flex flex-col items-center min-h-full p-2 sm:p-3">
    <GameHeader
      title="Black Hole"
      :connection-status="connectionStatus"
      :current-player="gameState.currentPlayer"
      :player="player"
      :game-over="gameOver"
      :winner="gameState.winner"
      :turn-label="`NEXT ${nextTile}`"
      :extra-info="gameOver ? 'Outlined tiles count. Lowest total wins.' : `Move ${gameState.totalMoves + 1} of 20`"
      :game-state="gameState"
      :socket="socket"
      :room-key="roomKey"
    />

    <div
      class="my-auto flex flex-col items-center gap-1.5 bg-white dark:bg-neo-card-bg neo-border neo-shadow-sm p-2 sm:p-3"
      :class="gameOver ? '' : gameState.currentPlayer === 1 ? 'ring-4 ring-blue-500' : 'ring-4 ring-rose-500'"
    >
      <div v-for="(cells, index) in rows" :key="index" class="flex justify-center gap-1.5">
        <button
          v-for="cell in cells"
          :key="cell.key"
          type="button"
          class="size-[clamp(2.5rem,13.75vw,3.25rem)] rounded-full flex items-center justify-center font-black text-base relative group touch-manipulation disabled:cursor-default enabled:cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-neo-text"
          :class="[
            cell.hole ? 'bg-purple-700' : cell.tile ? tileColor(cell.tile.player) : 'neo-border-2',
            cell.counts || cell.hole ? 'border-4 border-amber-400 ring-1 ring-black' : '',
            gameOver && cell.tile && !cell.counts ? 'saturate-25 opacity-75' : '',
            cell.last ? 'ring-3 ring-yellow-400 animate-token-place' : '',
          ]"
          :aria-label="cell.label"
          :disabled="!canPlay || !!cell.tile"
          @click="socket.emit('make-move', { roomKey, row: index + 1, col: cell.col })"
        >
          <img
            v-if="cell.hole"
            src="/icons/black-hole.svg"
            alt=""
            class="size-[85%] object-contain motion-safe:animate-[spin_8s_linear_infinite]"
          />
          <template v-else-if="cell.tile">
            <span class="flex flex-col items-center leading-none">
              <small class="text-[9px]">P{{ cell.tile.player }}</small>
              {{ cell.tile.turn }}
            </span>
          </template>
          <span
            v-else-if="canPlay"
            class="absolute inset-0 rounded-full border-2 border-dashed flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus:opacity-100 pointer-events-none"
            :class="player === 1 ? 'border-blue-500 text-blue-700 dark:text-blue-300' : 'border-rose-500 text-rose-700 dark:text-rose-300'"
          >{{ nextTile }}</span>
        </button>
      </div>
    </div>

    <div v-if="gameOver" class="flex flex-col items-center w-full max-w-sm mt-3 gap-3">
      <div aria-live="polite" class="w-full bg-white dark:bg-neo-card-bg neo-border neo-shadow-sm divide-y divide-neo-text/20 px-2 text-sm font-bold">
        <div v-for="score in scores" :key="score.seat" class="flex items-center gap-2 py-2">
          <span class="rounded-full p-1 text-xs" :class="tileColor(score.seat)">P{{ score.seat }}</span>
          <span class="truncate">{{ score.name }}</span>
          <span v-if="score.result" class="shrink-0 bg-neo-secondary text-black px-1 uppercase text-xs">{{ score.result }}</span>
          <span class="ml-auto text-right font-mono">
            <span v-if="score.tiles.length > 1">{{ score.tiles.join(' + ') }} = </span>
            <strong class="text-lg">{{ score.total }}</strong>
          </span>
        </div>
      </div>
      <button
        :disabled="ready || voted"
        class="bg-neo-accent text-white font-black py-2.5 px-6 min-h-11 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer neo-btn uppercase tracking-wider touch-manipulation"
        @click="newGame"
      >
        <span v-if="ready || voted" class="flex items-center gap-1.5">Waiting for opponent<WaitingIndicator /></span>
        <span v-else>Play Again</span>
      </button>
    </div>
  </div>
  <p v-else class="text-center">Invalid game state. Redirecting to lobby...</p>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { Socket } from 'socket.io-client';
import GameHeader from '../layout/GameHeader.vue';
import WaitingIndicator from '../ui/WaitingIndicator.vue';
import { useGame } from '../../composables/useGame.js';
import { useConfetti } from '../../composables/useConfetti.js';
import type { BlackHoleGameState } from '../../types/shared.js';
import { ALL_POSITIONS, getTriangleNeighbors } from '../../utils/blackHole.js';

defineEmits(['update-connection-status', 'update-player', 'update-room-key']);
const props = defineProps<{
  socket: Socket;
  player: number;
  roomKey: string;
  initialGameState: BlackHoleGameState;
  connectionStatus?: string;
}>();

const gameState = ref(props.initialGameState);
const gameOver = computed(() => gameState.value.totalMoves >= gameState.value.maxTurnsPerPlayer * 2);
const { ready, newGame } = useGame({
  socket: props.socket,
  player: props.player,
  roomKey: props.roomKey,
  gameState,
  gameOver: () => gameOver.value,
  lobbyRoute: '/black-hole/lobby',
});
const voted = computed(() => gameState.value.players.find((p) => p.player === props.player)?.ready);
const confetti = useConfetti();
watch(gameOver, (finished) => {
  if (finished && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) confetti.fire();
});

const canPlay = computed(() => !gameOver.value && gameState.value.players.length === 2 && gameState.value.currentPlayer === props.player);
const nextTile = computed(() => Math.floor(gameState.value.totalMoves / 2) + 1);
const hole = computed(() => gameOver.value && ALL_POSITIONS.find((key) => !gameState.value.circles[key]));
const neighbors = computed(() => hole.value ? getTriangleNeighbors(hole.value) : []);
const tileColor = (seat: number) => seat === 1 ? 'bg-blue-700 text-white' : 'bg-rose-700 text-white';

const rows = computed(() => Array.from({ length: 6 }, (_, index) => {
  const row = index + 1;
  return Array.from({ length: row }, (_, i) => {
    const col = i + 1;
    const key = `${row}-${col}`;
    const tile = gameState.value.circles[key];
    const last = !gameOver.value && gameState.value.lastMove?.row === row && gameState.value.lastMove.col === col;
    const counts = neighbors.value.includes(key);
    const detail = tile
      ? `Player ${tile.player}, tile ${tile.turn}${counts ? ', counted' : ''}${last ? ', last move' : ''}`
      : gameOver.value ? 'Black hole' : canPlay.value ? `Place ${nextTile.value}` : 'Empty';
    return { key, col, tile, last, counts, hole: key === hole.value, label: `Row ${row}, position ${col}. ${detail}` };
  });
}));

const scores = computed(() => {
  const { circles, players, scores: { player1, player2 } } = gameState.value;
  return [player1, player2].map((total, index) => {
    const seat = index + 1;
    const tiles = neighbors.value.map((key) => circles[key]).filter((tile) => tile.player === seat).map((tile) => tile.turn);
    return {
      seat, total,
      tiles: tiles.sort((a, b) => a - b),
      name: players.find((p) => p.player === seat)?.name || `Player ${seat}`,
      result: player1 === player2 ? 'Tie' : total === Math.min(player1, player2) ? 'Winner' : '',
    };
  });
});
</script>

<style scoped>
.black-hole {
  gap: 1rem;
  padding-bottom: calc(2rem + var(--safe-area-bottom, 0px));
}

.black-hole.playing {
  padding-bottom: calc(5rem + var(--safe-area-bottom, 0px));
}

@media (prefers-reduced-motion: reduce) {
  .black-hole :deep(*) {
    animation: none !important;
    transition: none !important;
  }
}
</style>
