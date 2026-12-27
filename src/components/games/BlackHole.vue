<template>
  <div
    v-if="isValidGame"
    class="flex-grow flex flex-col items-center justify-start sm:justify-between min-h-full p-2 sm:p-3 pb-16 sm:pb-4 pb-safe select-none"
  >
    <GameHeader
      title="Black Hole"
      :connection-status="connectionStatus"
      :current-player="gameState.currentPlayer"
      :player="player"
      :game-over="gameOver"
      :winner="gameState.winner"
      :extra-info="`P1: ${player1Turns}/${gameState.maxTurnsPerPlayer} | P2: ${player2Turns}/${gameState.maxTurnsPerPlayer}`"
      :game-state="gameState"
      :socket="socket"
      :room-key="roomKey"
    />

    <!-- Persistent Next Tile Indicator (visible on touch without hover) -->
    <div v-if="!gameOver" class="mb-1.5 flex items-center justify-center gap-2 text-xs font-black uppercase tracking-wider">
      <span class="px-2.5 py-1 bg-white dark:bg-neo-card-bg neo-border-2 text-neo-text flex items-center gap-1.5">
        <span class="text-neo-text/60">Next Tile:</span>
        <span
          class="inline-flex items-center justify-center w-5 h-5 rounded-full text-white text-[11px] font-black border border-black"
          :class="gameState.currentPlayer === 1 ? 'bg-blue-500' : 'bg-rose-500'"
        >{{ nextTurnNumber }}</span>
      </span>
    </div>

    <!-- Content Area -->
    <div
      class="flex-grow flex flex-col items-center justify-start sm:justify-center p-3 w-full"
    >
      <!-- Cosmic Board Card -->
      <div
        class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-2.5 sm:p-3 transition-all duration-100 flex flex-col items-center rounded-none my-auto"
        :class="boardTurnClass"
      >
        <!-- Triangular Grid -->
        <div
          v-for="row in 6"
          :key="row"
          class="flex justify-center mb-1 sm:mb-1.5"
          :class="{ 'mb-0': row === 6 }"
        >
          <button
            v-for="col in row"
            :key="`${row}-${col}`"
            type="button"
            class="w-[clamp(2.55rem,11.6vw,3.1rem)] h-[clamp(2.55rem,11.6vw,3.1rem)] rounded-full flex items-center justify-center font-black text-sm sm:text-base cursor-pointer mx-0.5 sm:mx-1.5 relative group touch-manipulation active:scale-95 transition-transform"
            :class="[getCircleStyle(row, col), lastMoveClass(row, col), { 'animate-token-place': getCircleData(row, col) && gameState.lastMove?.row === row && gameState.lastMove?.col === col }]"
            :aria-label="`Row ${row} Column ${col}`"
            @click="clickCircle(row, col)"
          >
            <!-- Slow spinning Vortex for Black Hole -->
            <img
              v-if="showBlackHoleIcon(row, col)"
              src="/icons/black-hole.svg"
              alt="Black Hole"
              class="w-[85%] h-[85%] object-contain p-0.5 animate-[spin_8s_linear_infinite]"
            />

            <!-- Placed token text -->
            <span v-else>{{ getCircleText(row, col) }}</span>

            <!-- Hover Turn Preview -->
            <span
              v-if="showHoverPreview(row, col)"
              class="absolute inset-0 rounded-full border-2 border-dashed flex items-center justify-center opacity-0 [@media(hover:hover)]:group-hover:opacity-60 pointer-events-none"
              :class="
                player === 1
                  ? 'border-blue-500 text-blue-500'
                  : 'border-rose-500 text-rose-500'
              "
            >
              {{ nextTurnNumber }}
            </span>
          </button>
      </div>
    </div>
  </div>

  <!-- Scores & Actions -->
  <div
        v-if="gameOver"
        class="flex flex-col items-center w-full max-w-sm mt-2.5 sm:mt-3.5 transition-all duration-300 animate-slide-up"
      >
        <div
          class="w-full bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm px-3 sm:px-4 py-1.5 mb-2.5 text-center rounded-none flex flex-wrap items-center justify-center gap-y-1 gap-x-4 text-xs sm:text-sm font-black uppercase"
        >
          <div class="flex items-center space-x-1.5 min-w-0 max-w-[46%]">
            <span class="text-neo-accent truncate">{{ p1Name }}:</span>
            <span class="font-mono shrink-0">{{ gameState.scores?.player1 || 0 }}</span>
          </div>
          <div class="flex items-center space-x-1.5 min-w-0 max-w-[46%]">
            <span class="text-neo-secondary truncate">{{ p2Name }}:</span>
            <span class="font-mono shrink-0">{{ gameState.scores?.player2 || 0 }}</span>
          </div>
        </div>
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
  <div
    v-else
    class="h-full flex flex-col items-center justify-center px-4 sm:px-6 md:px-8 py-3 sm:py-4 md:py-6 animate-fade-in"
  >
    <p class="text-lg sm:text-xl text-gray-600 dark:text-gray-400">
      Invalid game state. Redirecting to lobby...
    </p>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';
import { Socket } from 'socket.io-client';
import GameHeader from '../layout/GameHeader.vue';
import WaitingIndicator from '../ui/WaitingIndicator.vue';
import { useGame } from '../../composables/useGame.js';
import { useConfetti } from '../../composables/useConfetti.js';
import type { BlackHoleGameState as GameState } from '../../types/shared.js';

export default defineComponent({
  name: 'BlackHole',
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
        circles: {},
        currentPlayer: 1,
        totalMoves: 0,
        maxTurnsPerPlayer: 10,
        players: [],
        scores: { player1: 0, player2: 0 },
        winner: '',
      }
    );

    const game = useGame({
      socket: props.socket as any,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => gameState.value && gameState.value.totalMoves >= gameState.value.maxTurnsPerPlayer * 2,
      lobbyRoute: '/black-hole/lobby',
    });

    const confetti = useConfetti();

    watch(() => gameState.value?.totalMoves >= (gameState.value?.maxTurnsPerPlayer || 10) * 2, (newVal, oldVal) => {
      if (newVal && !oldVal) {
        setTimeout(() => confetti.fire(), 300);
      }
    });

    return { ...game, gameState, confetti };
  },
  data() {
    return {};
  },
  computed: {
    p1Name(): string {
      const p = this.gameState.players.find((p: any) => p.player === 1);
      return p?.name || 'Player 1';
    },
    p2Name(): string {
      const p = this.gameState.players.find((p: any) => p.player === 2);
      return p?.name || 'Player 2';
    },
    isValidGame() {
      return this.roomKey && this.player && this.gameState.players.length >= 1;
    },
    currentPlayerClass() {
      return this.gameState.currentPlayer === 1
        ? 'text-blue-600'
        : 'text-red-600';
    },
    gameOver() {
      return this.gameState.totalMoves >= this.gameState.maxTurnsPerPlayer * 2;
    },
    player1Turns() {
      return Object.values(this.gameState.circles).filter(
        (circle) => circle.player === 1
      ).length;
    },
    player2Turns() {
      return Object.values(this.gameState.circles).filter(
        (circle) => circle.player === 2
      ).length;
    },
    allPositions() {
      const positions = [];
      for (let row = 1; row <= 6; row++) {
        for (let col = 1; col <= row; col++) {
          positions.push(`${row}-${col}`);
        }
      }
      return positions;
    },
    remainingPositions() {
      const taken = Object.keys(this.gameState.circles);
      return this.allPositions.filter((pos) => !taken.includes(pos));
    },
    nextTurnNumber() {
      return Math.floor(this.gameState.totalMoves / 2) + 1;
    },
    boardTurnClass() {
      if (this.gameOver) return '';
      if (this.gameState.currentPlayer === 1) {
        return 'ring-4 ring-blue-500 dark:ring-blue-400 ring-offset-2 dark:ring-offset-slate-900';
      } else {
        return 'ring-4 ring-rose-500 dark:ring-rose-400 ring-offset-2 dark:ring-offset-slate-900';
      }
    },
    winnerTextClass() {
      if (!this.gameOver) return '';
      const winnerText = this.gameState.winner.toLowerCase();
      if (winnerText.includes('tie')) {
        return 'text-gray-600';
      }
      const me = this.gameState.players.find((p: any) => p.player === this.player);
      if (me && me.name && winnerText.includes(me.name.toLowerCase())) {
        return 'text-green-600';
      }
      if (winnerText.includes(`player ${this.player} wins`)) {
        return 'text-green-600';
      }
      return 'text-red-600';
    },
  },
  methods: {
    clickCircle(row: number, col: number) {
      if (
        this.gameOver
        || this.player !== this.gameState.currentPlayer
        || this.gameState.players.length < 2
      ) {
        return;
      }
      this.socket.emit('make-move', { roomKey: this.roomKey, row, col });
    },
    showHoverPreview(row: number, col: number) {
      if (
        this.gameOver
        || this.player !== this.gameState.currentPlayer
        || this.gameState.players.length < 2
      ) {
        return false;
      }
      return !this.getCircleData(row, col);
    },
    getCircleData(row: number, col: number) {
      return this.gameState.circles[`${row}-${col}`] || null;
    },
    getCircleStyle(row: number, col: number) {
      const key = `${row}-${col}`;
      const data = this.getCircleData(row, col);

      if (this.gameOver && this.remainingPositions.includes(key)) {
        return 'bg-purple-600 dark:bg-purple-800 neo-border-2 shadow-[2px_2px_0px_0px_var(--color-neo-shadow)] scale-105';
      }

      if (this.gameOver && this.remainingPositions.length === 1) {
        const blackCircle = this.remainingPositions[0];
        const [blackRow, blackCol] = blackCircle.split('-').map(Number);
        const neighbors = this.getNeighbors(blackRow, blackCol);
        if (neighbors.includes(key)) {
          return data
            ? data.player === 1
              ? 'bg-blue-500 dark:bg-blue-600 border-4 border-amber-400 dark:border-amber-300 text-white scale-105'
              : 'bg-rose-500 dark:bg-rose-600 border-4 border-amber-400 dark:border-amber-300 text-white scale-105'
            : 'bg-white dark:bg-neo-card-bg border-4 border-amber-400 dark:border-amber-300';
        }
      }

      if (data) {
        return data.player === 1
          ? 'bg-blue-500 dark:bg-blue-600 neo-border-2 text-white'
          : 'bg-rose-500 dark:bg-rose-600 neo-border-2 text-white';
      }

      return 'bg-white dark:bg-neo-card-bg neo-border-2 text-neo-text/40 [@media(hover:hover)]:hover:border-neo-accent [@media(hover:hover)]:hover:bg-neo-secondary/20';
    },
    getCircleText(row: number, col: number) {
      const data = this.getCircleData(row, col);
      return data?.turn || '';
    },
    lastMoveClass(row: number, col: number) {
      if (!this.gameState.lastMove) return '';
      return this.gameState.lastMove.row === row && this.gameState.lastMove.col === col
        ? 'ring-4 ring-yellow-400 dark:ring-yellow-300 ring-offset-2 dark:ring-offset-neo-card-bg z-10'
        : '';
    },
    showBlackHoleIcon(row: number, col: number) {
      const key = `${row}-${col}`;
      return this.gameOver && this.remainingPositions.includes(key);
    },
    getNeighbors(row: number, col: number) {
      const neighbors = [];
      if (col > 1) neighbors.push(`${row}-${col - 1}`);
      if (col < row) neighbors.push(`${row}-${col + 1}`);
      if (row > 1) {
        if (col <= row - 1) neighbors.push(`${row - 1}-${col}`);
        if (col > 1) neighbors.push(`${row - 1}-${col - 1}`);
      }
      if (row < 6) {
        neighbors.push(`${row + 1}-${col}`);
        if (col <= row) neighbors.push(`${row + 1}-${col + 1}`);
      }
      return neighbors.filter((pos) => this.allPositions.includes(pos));
    },
  },
});
</script>
