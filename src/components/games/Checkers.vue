<template>
  <div
    v-if="isValidGame"
    class="checkers flex-grow flex flex-col items-center justify-start sm:justify-between min-h-full p-2 sm:p-3 pb-[max(4.5rem,var(--safe-area-bottom))] sm:pb-4 select-none"
  >
    <GameHeader
      title="Checkers"
      :connection-status="connectionStatus"
      :current-player="gameState.currentPlayer"
      :player="player"
      :game-over="gameOver"
      :winner="gameState.winner"
      :game-state="gameState"
      :socket="socket"
      :room-key="roomKey"
    />

    <div role="status" class="min-h-8 text-center text-sm font-bold text-neo-text">
      <span v-if="gameState.lastMovePromoted">King crowned! </span>
      <span v-if="gameState.endReason === 'capture'">Player {{ gameState.currentPlayer }} lost all pieces.</span>
      <span v-else-if="gameState.endReason === 'immobilization'">Player {{ gameState.currentPlayer }} has no legal moves.</span>
      <span v-else-if="gameState.endReason === 'kings'">Only kings remain. {{ kingCounts }}</span>
      <span v-else-if="mustJump" class="inline-block px-2 py-1 bg-amber-300 text-black border-2 border-black">
        {{ gameState.mustCapturePos ? 'Jump again with the same piece' : selected ? 'Jump to a diamond' : 'Capture required. Choose a marked piece.' }}
      </span>
      <span v-else-if="canPlay">{{ selected ? 'Move to a dot' : 'Choose a piece' }}</span>
    </div>

    <div class="flex-grow flex items-center justify-center py-1 w-full">
      <div class="bg-white dark:bg-neo-card-bg neo-border neo-shadow-sm sm:neo-shadow p-1 sm:p-2 w-full max-w-[min(max(280px,calc(100dvh-270px)),440px)]">
        <div class="grid grid-cols-8 aspect-square" role="group" aria-label="Checkers board. Use arrow keys to move and Enter or Space to select.">
          <button
            v-for="(square, index) in squares"
            :key="index"
            type="button"
            class="aspect-square flex items-center justify-center relative p-0 border-0 touch-manipulation focus-visible:z-20 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-violet-500"
            :class="[
              square.dark ? 'bg-slate-300 dark:bg-slate-700' : 'bg-white dark:bg-slate-900',
              square.active ? 'cursor-pointer' : 'cursor-default',
              square.selected ? 'bg-amber-300! ring-2 ring-inset ring-black' : square.last ? 'ring-4 ring-inset ring-yellow-400' : '',
            ]"
            :aria-label="square.label"
            :aria-disabled="!square.active"
            :aria-pressed="square.selected"
            :tabindex="index === focusIndex ? 0 : -1"
            @focus="focusIndex = index"
            @keydown="navigate($event, index)"
            @click="choose(square)"
          >
            <span
              v-if="square.piece"
              class="w-[78%] h-[78%] rounded-full flex items-center justify-center relative border-2 border-black text-white shadow-[1px_2px_0_#000]"
              :class="[
                square.piece % 2 ? 'bg-blue-600' : 'bg-rose-600',
                square.piece > 2 ? 'border-yellow-300! text-yellow-200!' : '',
                square.marked ? 'ring-2 ring-amber-400' : '',
                square.landing ? 'animate-piece-slide' : '',
              ]"
            >
              <span v-if="square.piece > 2" class="text-lg leading-none">&#9818;</span>
              <span v-if="square.marked" class="absolute -top-1 -right-1 size-4 bg-amber-300 border border-black text-black font-black text-xs leading-none">!</span>
            </span>
            <span
              v-if="square.target"
              class="border-2 border-black bg-emerald-400"
              :class="mustJump ? 'size-[40%] rotate-45' : 'size-[32%] rounded-full'"
            ></span>
          </button>
        </div>
      </div>
    </div>

    <div v-if="gameOver" class="w-full max-w-lg flex flex-col items-center justify-center py-2 animate-slide-up">
      <button
        @click="newGame"
        :disabled="ready"
        class="bg-neo-accent text-white font-black py-2.5 px-6 min-h-11 rounded-none transition-all duration-100 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 cursor-pointer neo-btn uppercase tracking-wider touch-manipulation"
      >
        <span v-if="ready" class="flex items-center gap-1.5 justify-center">Waiting for opponent<WaitingIndicator /></span>
        <span v-else>Play Again</span>
      </button>
    </div>
  </div>
  <div v-else class="h-full flex flex-col items-center justify-center p-6 animate-fade-in">
    <p class="text-lg text-gray-500 dark:text-gray-400 font-medium">
      Invalid game state. Redirecting to lobby...
    </p>
  </div>
</template>

<script lang="ts">
import { getAllLegalMoves, isJump } from '../../utils/checkers.js';
import { computed, defineComponent, PropType, ref, watch } from 'vue';
import { Socket } from 'socket.io-client';
import GameHeader from '../layout/GameHeader.vue';
import WaitingIndicator from '../ui/WaitingIndicator.vue';
import { useGame } from '../../composables/useGame.js';
import { useConfetti } from '../../composables/useConfetti.js';
import type { CheckersGameState as GameState } from '../../types/shared.js';

export default defineComponent({
  name: 'Checkers',
  components: { GameHeader, WaitingIndicator },
  emits: ['update-connection-status', 'update-player', 'update-room-key'],
  props: {
    socket: { type: Object as PropType<Socket>, required: true },
    player: { type: Number, required: true },
    roomKey: { type: String, required: true },
    initialGameState: { type: Object as PropType<GameState>, required: true },
    connectionStatus: String,
  },
  setup(props) {
    const gameState = ref<GameState>(
      props.initialGameState || {
        board: Array.from({ length: 8 }, () => Array(8).fill(0)),
        currentPlayer: 1,
        winner: '',
        players: [],
        totalMoves: 0,
        mustCapturePos: null,
      }
    );

    const game = useGame({
      socket: props.socket as any,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => !!gameState.value?.winner,
      lobbyRoute: '/checkers/lobby',
    });

    const confetti = useConfetti();

    watch(() => gameState.value?.winner, (newVal, oldVal) => {
      if (newVal && !oldVal && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setTimeout(() => confetti.fire(), 300);
      }
    });

    const canPlay = computed(() => !gameState.value.winner && props.player === gameState.value.currentPlayer
      && gameState.value.players.length === 2);
    const moves = computed(() => {
      const { board, currentPlayer, mustCapturePos } = gameState.value;
      return canPlay.value ? getAllLegalMoves(board, currentPlayer, mustCapturePos) : [];
    });
    const mustJump = computed(() => moves.value.some(isJump));
    const choice = ref<string | null>(null);
    const selected = computed(() => canPlay.value ? gameState.value.mustCapturePos ?? choice.value : null);
    const focusIndex = ref(40);
    watch(gameState, () => {
      choice.value = null;
    });
    const kingCounts = computed(() => {
      const pieces = gameState.value.board.flat();
      return [1, 2].map((player) => 'P' + player + ' (' + pieces.filter((v) => v === player + 2).length + ')').join(' / ');
    });

    const squares = computed(() => Array.from({ length: 64 }, (_, index) => {
      const position = props.player === 2 ? 63 - index : index;
      const row = Math.floor(position / 8);
      const col = position % 8;
      const key = row + ',' + col;
      const piece = gameState.value.board[row][col];
      const start = moves.value.some((m) => m.fromRow === row && m.fromCol === col);
      const target = moves.value.find((m) => m.fromRow + ',' + m.fromCol === selected.value && m.toRow === row && m.toCol === col);
      const marked = start && mustJump.value;
      const landing = gameState.value.lastMoveTo === key;
      const origin = gameState.value.lastMoveFrom === key;
      const label = [
        'Row ' + (Math.floor(index / 8) + 1) + ' column ' + (index % 8 + 1),
        piece ? (piece % 2 ? 'Player 1' : 'Player 2') + (piece > 2 ? ' king' : ' piece') : 'empty',
        marked && 'must capture', target && (mustJump.value ? 'jump here' : 'step here'),
        landing && 'last destination', origin && 'last origin',
      ].filter(Boolean).join(', ');
      return {
        key, piece, target, marked, landing, label, dark: (row + col) % 2 === 1,
        active: start || !!target, selected: key === selected.value, last: landing || origin,
      };
    }));

    function choose(square: typeof squares.value[number]) {
      if (!square.active) return;
      if (square.target) {
        props.socket.emit('make-move', { roomKey: props.roomKey, ...square.target });
        choice.value = null;
      } else {
        choice.value = square.selected ? null : square.key;
      }
    }

    function navigate(event: KeyboardEvent, index: number) {
      const row = Math.floor(index / 8);
      const col = index % 8;
      const offsets: Record<string, number> = {
        ArrowLeft: col > 0 ? -1 : 0, ArrowRight: col < 7 ? 1 : 0,
        ArrowUp: row > 0 ? -8 : 0, ArrowDown: row < 7 ? 8 : 0,
      };
      if (!(event.key in offsets)) return;
      event.preventDefault();
      const board = (event.currentTarget as HTMLElement).parentElement!;
      (board.children[index + offsets[event.key]] as HTMLElement).focus();
    }

    return { ...game, gameState, canPlay, selected, mustJump, squares, choose, navigate, focusIndex, kingCounts };
  },
  computed: {
    isValidGame() {
      return this.roomKey && this.player && this.gameState.players?.length >= 1;
    },
    gameOver() {
      return !!this.gameState.winner;
    },
  },
});
</script>

<style scoped>
@media (prefers-reduced-motion: reduce) {
  .checkers :deep(*) {
    animation: none !important;
    transition: none !important;
  }
}
</style>
