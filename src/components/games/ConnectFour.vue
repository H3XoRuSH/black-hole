<template>
  <div
    v-if="isValidGame"
    class="flex-grow flex flex-col items-center justify-start sm:justify-between min-h-full p-2 sm:px-6 pb-safe select-none"
  >
    <!-- Game Header -->
    <GameHeader
      title="Connect Four"
      :connection-status="connectionStatus"
      :current-player="gameState.currentPlayer"
      :player="player"
      :game-over="gameOver"
      :winner="gameState.winner"
      :game-state="gameState"
      :socket="socket"
      :room-key="roomKey"
    />

    <div class="flex-grow flex items-center justify-center py-2 w-full">
      <div
        role="group"
        aria-label="Connect Four board"
        class="board grid grid-cols-7 bg-white dark:bg-neo-card-bg neo-border neo-shadow-sm sm:neo-shadow p-1 sm:p-2 w-full"
        :class="{ finished: gameOver }"
      >
        <button
          v-for="(landing, col) in landingRows"
          :key="col"
          type="button"
          class="column flex flex-col items-center gap-1 sm:gap-2 p-0.5 sm:p-1 touch-manipulation enabled:cursor-pointer disabled:cursor-not-allowed"
          :disabled="!canPlay || landing < 0"
          :aria-label="columnLabel(col, landing)"
          @click="makeMove(col)"
        >
          <span v-if="!gameOver" class="h-7 sm:h-9 grid place-items-center font-black text-lg" aria-hidden="true">
            <span v-if="landing < 0">×</span>
            <svg v-else viewBox="0 0 24 24" class="size-6" :class="canPlay ? discColor(player) : 'opacity-25'" fill="none" stroke="currentColor" stroke-width="3">
              <path d="M12 3v17M4 12l8 8 8-8" />
            </svg>
          </span>
          <span
            v-for="(row, r) in gameState.board"
            :key="r"
            class="slot w-full aspect-square rounded-full relative bg-neo-bg neo-border-2 grid place-items-center"
            :class="{ winning: !dropping && winningCells.has(r * 7 + col) }"
          >
            <span
              v-if="row[col]"
              class="disc"
              :class="[discColor(row[col]), { newest: isLast(r, col), dropping: dropping && isLast(r, col) }]"
              :style="{ '--steps': r + 1 }"
              @animationend="settle"
              @animationcancel="settle"
            ></span>
            <span v-else-if="canPlay && r === landing" class="disc preview" :class="discColor(player)"></span>
          </span>
        </button>
      </div>
    </div>

    <!-- Footer Controls -->
    <div v-if="gameOver" class="w-full max-w-lg flex flex-col items-center justify-center pt-2 pb-8 motion-safe:animate-slide-up">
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
import { defineComponent, PropType, onBeforeUnmount, ref, watch } from 'vue';
import { Socket } from 'socket.io-client';
import GameHeader from '../layout/GameHeader.vue';
import WaitingIndicator from '../ui/WaitingIndicator.vue';
import { useGame } from '../../composables/useGame.js';
import { useConfetti } from '../../composables/useConfetti.js';
import type { ConnectFourGameState as GameState } from '../../types/shared.js';

export default defineComponent({
  name: 'ConnectFour',
  components: {
    GameHeader,
    WaitingIndicator,
  },
  emits: ['update-connection-status', 'update-player', 'update-room-key'],
  props: {
    socket: {
      type: Object as PropType<Socket>,
      required: true,
    },
    player: {
      type: Number,
      required: true,
    },
    roomKey: {
      type: String,
      required: true,
    },
    initialGameState: {
      type: Object as PropType<GameState>,
      required: true,
    },
    connectionStatus: String,
  },
  setup(props) {
    const gameState = ref<GameState>(
      props.initialGameState || {
        board: Array(6)
          .fill(null)
          .map(() => Array(7).fill(null)),
        currentPlayer: 1,
        totalMoves: 0,
        players: [],
        winner: '',
        winningLines: [],
      }
    );

    const game = useGame({
      socket: props.socket as any,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => !!gameState.value?.winner,
      lobbyRoute: '/connect-four/lobby',
    });

    const confetti = useConfetti();
    const dropping = ref(false);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function restore({ gameState: restored }: { gameState: GameState }) {
      gameState.value = restored;
      dropping.value = false;
      game.ready.value = !!restored.players.find((p) => p.player === props.player)?.ready;
    }
    props.socket.on('reconnect-success', restore);
    onBeforeUnmount(() => props.socket.off('reconnect-success', restore));

    // Only animate a new move, never the snapshot received on mount or reconnect.
    watch(() => gameState.value.totalMoves, (moves, previous) => {
      dropping.value = moves === previous + 1 && !!gameState.value.lastMove && !reducedMotion.matches;
    }, { flush: 'sync' });

    function settle(event: AnimationEvent) {
      if (!(event.target as HTMLElement).classList.contains('dropping')) return;
      dropping.value = false;
      if (gameState.value.winningLines?.length && !reducedMotion.matches) confetti.fire();
    }

    return { ...game, gameState, dropping, settle };
  },
  computed: {
    isValidGame() {
      return !!(this.roomKey && this.player && this.gameState.players?.length);
    },
    gameOver() {
      return !!this.gameState.winner;
    },
    canPlay() {
      return !this.gameOver && this.player === this.gameState.currentPlayer && this.gameState.players.length === 2;
    },
    landingRows() {
      const { board } = this.gameState;
      return board[0].map((_, col) => board.findIndex((row) => row[col] !== null))
        .map((first) => first === -1 ? board.length - 1 : first - 1);
    },
    winningCells() {
      return new Set((this.gameState.winningLines ?? []).flat().map(({ row, col }) => row * 7 + col));
    },
  },
  methods: {
    columnLabel(col: number, landing: number) {
      const action = landing < 0 ? 'full' : `drop to row ${landing + 1}`;
      const discs = this.gameState.board.map((row) => row[col]).filter(Boolean);
      return `Column ${col + 1}, ${action}. Players from bottom up: ${discs.reverse().join(', ') || 'empty'}`;
    },
    makeMove(col: number) {
      if (!this.canPlay || this.landingRows[col] < 0) return;
      this.socket.emit('make-move', { roomKey: this.roomKey, col });
    },
    discColor(player: number | null) {
      return player === 1 ? 'text-blue-500 dark:text-blue-400' : 'text-rose-500 dark:text-rose-400';
    },
    isLast(row: number, col: number) {
      const move = this.gameState.lastMove;
      return move?.row === row && move.col === col;
    },
  },
});
</script>

<style scoped>
.board {
  max-width: clamp(300px, 100dvh - 270px, 480px);
}
.board.finished {
  max-width: clamp(300px, 100dvh - 370px, 480px);
}
.column:focus-visible {
  outline: 2px solid currentColor;
}
.disc {
  display: grid;
  place-items: center;
  width: 92%;
  height: 92%;
  border-radius: 50%;
  background: currentColor;
}
.preview {
  visibility: hidden;
  opacity: .45;
  border: 2px dashed var(--color-neo-text);
}
.column:focus-visible .preview {
  visibility: visible;
}
@media (hover: hover) {
  .column:hover .preview {
    visibility: visible;
  }
  .column:enabled:hover {
    background: color-mix(in srgb, currentColor 8%, transparent);
  }
}
.newest::after {
  content: '';
  width: 38%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #facc15;
  border: 2px solid #171717;
}
.winning {
  background: #facc15;
  outline: 2px solid #facc15;
}
.winning .disc {
  box-shadow: inset 0 0 0 3px #171717;
}
.dropping {
  z-index: 1;
  animation: drop .32s ease-in;
}
@keyframes drop {
  from { transform: translateY(calc(-120% * var(--steps))); }
  85% { transform: translateY(0); }
  93% { transform: translateY(-7%); }
  to { transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .dropping { animation: none; }
}
</style>
