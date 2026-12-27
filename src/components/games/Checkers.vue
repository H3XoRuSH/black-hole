<template>
  <div
    v-if="isValidGame"
    class="flex-grow flex flex-col items-center justify-start sm:justify-between min-h-full p-2 sm:p-3 pb-16 sm:pb-4 pb-safe select-none"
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

    <div
      v-if="isMyTurn() && mustCaptureActive"
      class="mb-1.5 px-3 py-1 bg-amber-400 text-black border-2 border-black text-xs font-black uppercase tracking-wider"
    >
      Capture required! Select a highlighted piece
    </div>

    <div class="flex-grow flex items-center justify-center py-1 sm:py-1.5 w-full">
      <div
        class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-1 sm:p-2 rounded-none w-full max-w-[min(calc(100vw-1rem),calc(100dvh-235px),420px)]"
      >
        <div class="grid grid-cols-8 gap-0 aspect-square">
          <button
            v-for="(_, idx) in 64"
            :key="idx"
            type="button"
            class="aspect-square flex items-center justify-center relative p-0 border-0 touch-manipulation"
            :class="[getSquareClass(idx), isInteractiveSquare(idx) ? 'cursor-pointer' : 'cursor-default']"
            :aria-label="`Square row ${rowCol(idx).r + 1} column ${rowCol(idx).c + 1}`"
            @click="handleClick(idx)"
          >
            <div
              v-if="getPiece(idx)"
              class="w-[82%] h-[82%] rounded-full flex items-center justify-center transition-all duration-150 relative"
              :class="[
                getPieceClass(idx),
                isMandatoryCapturePiece(idx) ? 'ring-3 ring-amber-400 animate-pulse' : '',
                isInteractiveSquare(idx) ? 'active:scale-95' : '',
                { 'animate-piece-slide': gameState.lastMoveTo === `${actualRowCol(idx).r},${actualRowCol(idx).c}` }
              ]"
            >
              <span v-if="isKingPiece(idx)" class="text-xs sm:text-sm font-black leading-none select-none">
                &#9818;
              </span>
            </div>
            <div
              v-if="isValidTarget(idx)"
              class="absolute inset-0 flex items-center justify-center pointer-events-none z-10"
            >
              <div class="w-4 h-4 rounded-full bg-emerald-400 dark:bg-emerald-500 border-2 border-neo-border animate-pulse"></div>
            </div>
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
import { defineComponent, PropType, ref, watch } from 'vue';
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
      if (newVal && !oldVal) {
        setTimeout(() => confetti.fire(), 300);
      }
    });

    return { ...game, gameState, confetti };
  },
  data() {
    return {
      selectedIdx: null as number | null,
    };
  },
  computed: {
    isValidGame() {
      return this.roomKey && this.player && this.gameState.players && this.gameState.players.length >= 1;
    },
    gameOver() {
      return !!this.gameState.winner;
    },
    mustCaptureActive(): boolean {
      if (this.gameOver || !this.gameState.board) return false;
      return !!this.gameState.mustCapturePos || this.hasAnyCapture(this.player);
    },
  },
  methods: {
    rowCol(idx: number) {
      return { r: Math.floor(idx / 8), c: idx % 8 };
    },
    actualRowCol(idx: number) {
      const { r, c } = this.rowCol(idx);
      if (this.player === 2) return { r: 7 - r, c: 7 - c };
      return { r, c };
    },
    idx(r: number, c: number) {
      return r * 8 + c;
    },
    getSquareClass(idx: number) {
      const { r, c } = this.rowCol(idx);
      const isDark = (r + c) % 2 === 1;
      const selected = this.selectedIdx === idx;
      const { r: ar, c: ac } = this.actualRowCol(idx);
      const lastMoveTarget = this.gameState.lastMoveTo === `${ar},${ac}`;
      const lastMoveFrom = this.gameState.lastMoveFrom === `${ar},${ac}`;

      let cls = isDark
        ? 'bg-slate-200 dark:bg-slate-800 text-neo-text'
        : 'bg-white dark:bg-neo-card-bg text-neo-text';

      if (selected) {
        cls += ' ring-4 ring-yellow-400 dark:ring-yellow-300 ring-inset z-20';
      } else if (lastMoveTarget || lastMoveFrom) {
        cls += ' ring-4 ring-yellow-400/50 dark:ring-yellow-300/50 ring-inset z-10';
      }
      return cls;
    },
    getPiece(idx: number) {
      const { r, c } = this.actualRowCol(idx);
      return this.gameState.board[r][c] || null;
    },
    isKingPiece(idx: number) {
      const v = this.getPiece(idx);
      return v === 3 || v === 4;
    },
    getCapturesForPiece(r: number, c: number): [number, number][] {
      const v = this.gameState.board[r][c];
      if (!v) return [];
      const opp = v % 2 === 1 ? 2 : 1;
      const dirs: [number, number][] = v === 3 || v === 4
        ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
        : v === 1 || v === 3
          ? [[-1, -1], [-1, 1]]
          : [[1, -1], [1, 1]];
      const results: [number, number][] = [];
      for (const [dr, dc] of dirs) {
        const mr = r + dr;
        const mc = c + dc;
        const tr = r + 2 * dr;
        const tc = c + 2 * dc;
        if (
          tr >= 0 && tr < 8 && tc >= 0 && tc < 8
          && this.gameState.board[mr]?.[mc]
          && (this.gameState.board[mr][mc] === opp || this.gameState.board[mr][mc] === opp + 2)
          && this.gameState.board[tr][tc] === 0
        ) {
          results.push([tr, tc]);
        }
      }
      return results;
    },
    hasAnyCapture(player: number): boolean {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const v = this.gameState.board[r][c];
          if (v && (v === player || v === player + 2) && this.getCapturesForPiece(r, c).length > 0) {
            return true;
          }
        }
      }
      return false;
    },
    getSimpleMoves(r: number, c: number): [number, number][] {
      const v = this.gameState.board[r][c];
      if (!v) return [];
      const dirs: [number, number][] = v === 3 || v === 4
        ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
        : v === 1 || v === 3
          ? [[-1, -1], [-1, 1]]
          : [[1, -1], [1, 1]];
      const results: [number, number][] = [];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && this.gameState.board[nr][nc] === 0) {
          results.push([nr, nc]);
        }
      }
      return results;
    },
    getValidTargets(r: number, c: number): [number, number][] {
      const v = this.gameState.board[r][c];
      if (!v) return [];
      const p = v <= 2 ? v : v - 2;
      if (p !== this.player) return [];

      if (this.gameState.mustCapturePos) {
        const [mustR, mustC] = this.gameState.mustCapturePos.split(',').map(Number);
        if (r !== mustR || c !== mustC) return [];
      }

      const captures = this.getCapturesForPiece(r, c);
      if (captures.length > 0) return captures;

      if (this.hasAnyCapture(this.player)) return [];

      return this.getSimpleMoves(r, c);
    },
    getPieceClass(idx: number) {
      const v = this.getPiece(idx);
      if (v === 1) return 'bg-blue-500 dark:bg-blue-600 neo-border-2 text-white';
      if (v === 2) return 'bg-rose-500 dark:bg-rose-600 neo-border-2 text-white';
      if (v === 3) return 'bg-blue-500 dark:bg-blue-600 border-[3px] sm:border-4 border-yellow-400 dark:border-yellow-300 text-yellow-400 dark:text-yellow-300 font-black shadow-[2px_2px_0px_0px_#000000]';
      if (v === 4) return 'bg-rose-500 dark:bg-rose-600 border-[3px] sm:border-4 border-yellow-400 dark:border-yellow-300 text-yellow-400 dark:text-yellow-300 font-black shadow-[2px_2px_0px_0px_#000000]';
      return '';
    },
    isMyTurn() {
      return !this.gameOver && this.player === this.gameState.currentPlayer && this.gameState.players.length === 2;
    },
    isMandatoryCapturePiece(idx: number): boolean {
      if (!this.isMyTurn() || !this.mustCaptureActive) return false;
      const { r, c } = this.actualRowCol(idx);
      const v = this.gameState.board[r][c];
      if (!v || (v !== this.player && v !== this.player + 2)) return false;
      if (this.gameState.mustCapturePos) {
        const [mustR, mustC] = this.gameState.mustCapturePos.split(',').map(Number);
        return r === mustR && c === mustC;
      }
      return this.getCapturesForPiece(r, c).length > 0;
    },
    isInteractiveSquare(idx: number): boolean {
      if (!this.isMyTurn()) return false;
      if (this.isValidTarget(idx)) return true;
      const { r, c } = this.actualRowCol(idx);
      const v = this.gameState.board[r][c];
      if (!v || (v !== this.player && v !== this.player + 2)) return false;
      return this.getValidTargets(r, c).length > 0;
    },
    isValidTarget(idx: number) {
      if (this.selectedIdx === null) return false;
      const { r, c } = this.actualRowCol(idx);
      const { r: sr, c: sc } = this.actualRowCol(this.selectedIdx);
      const targets = this.getValidTargets(sr, sc);
      return targets.some(([tr, tc]) => tr === r && tc === c);
    },
    handleClick(idx: number) {
      if (!this.isMyTurn()) return;
      const { r, c } = this.actualRowCol(idx);
      const v = this.gameState.board[r][c];

      if (this.selectedIdx !== null) {
        const { r: sr, c: sc } = this.actualRowCol(this.selectedIdx);
        const targets = this.getValidTargets(sr, sc);
        const isTarget = targets.some(([tr, tc]) => tr === r && tc === c);
        if (isTarget) {
          this.selectedIdx = null;
          this.socket.emit('make-move', { roomKey: this.roomKey, fromRow: sr, fromCol: sc, toRow: r, toCol: c });
          return;
        }
      }

      if (v && (v === this.player || v === this.player + 2)) {
        const targets = this.getValidTargets(r, c);
        if (targets.length > 0) {
          this.selectedIdx = idx;
          return;
        }
      }

      this.selectedIdx = null;
    },
  },
  watch: {
    'gameState.currentPlayer'() {
      this.selectedIdx = null;
    },
    'gameState.winner'() {
      this.selectedIdx = null;
    },
  },
});
</script>
