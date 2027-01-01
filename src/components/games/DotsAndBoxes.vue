<template>
  <div
    v-if="isValidGame"
    class="flex-grow flex flex-col items-center min-h-full px-2 pt-2 sm:px-4 sm:pt-4 pb-[calc(4rem+var(--safe-area-bottom))] sm:pb-[calc(2rem+var(--safe-area-bottom))] select-none"
  >
    <!-- Game Header -->
    <GameHeader
      title="Dots and Boxes"
      :connection-status="connectionStatus"
      :current-player="gameState.currentPlayer"
      :player="player"
      :game-over="gameOver"
      :winner="gameState.winner"
      :game-state="gameState"
      :socket="socket"
      :room-key="roomKey"
    >
      <template #player-badge="{ seat }">
        <span
          class="flex items-center gap-1 shrink-0 font-mono font-black text-sm sm:text-base"
          :class="seat === 1 ? 'ml-auto' : 'mr-auto flex-row-reverse'"
        >
          <span v-if="gain && lastOwner === seat" class="bg-yellow-300 text-black px-1 text-xs">+{{ gain }}</span>
          <span
            class="min-w-6 px-1 text-center text-black border border-black"
            :class="seat === 1 ? 'bg-blue-300' : 'bg-rose-300'"
            :aria-label="'Player ' + seat + ' score'"
          >{{ seat === 1 ? gameState.scores.player1 : gameState.scores.player2 }}</span>
        </span>
      </template>
    </GameHeader>

    <p v-if="!gameOver" role="status" class="text-xs sm:text-sm font-black uppercase tracking-wide text-neo-text mb-2">
      <template v-if="gain">P{{ lastOwner }} scores {{ gain }} and plays again</template>
      <template v-else>{{ 16 - gameState.scores.player1 - gameState.scores.player2 }} boxes left</template>
    </p>
    <!-- Dots & Boxes Board Container -->
    <div class="flex items-center justify-center pt-2 pb-3 w-full">
      <div
        class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-4 sm:p-6 rounded-none w-full max-w-[min(calc(100vw-1.5rem),max(290px,calc(100dvh-310px)),380px)] aspect-square relative"
      >
        <!-- Board Layout Area -->
        <div class="relative w-full h-full">
          <!-- Render Boxes -->
          <div
            v-for="box in boxes"
            :key="`box-${box.key}`"
            :id="`box-${box.key}`"
            class="absolute flex items-center justify-center pointer-events-none"
            :style="{
              top: `${box.r * 25}%`,
              left: `${box.c * 25}%`,
              width: '25%',
              height: '25%',
              zIndex: 5,
            }"
          >
            <div
              v-if="gameState.boxes[box.key]"
              class="w-[calc(100%-4px)] h-[calc(100%-4px)] flex items-center justify-center scale-95 text-xl font-black"
              :class="getBoxClass(box.key)"
            >
              P{{ gameState.boxes[box.key] }}
            </div>
          </div>

          <button
            v-for="line in lines"
            :key="line.key"
            :id="'line-' + line.key"
            type="button"
            class="edge absolute flex items-center justify-center touch-manipulation enabled:cursor-pointer"
            :class="{
              vertical: line.vertical,
              claimed: gameState.lines[line.key],
              latest: gameState.lastMove?.lineKey === line.key,
              'text-blue-500': (gameState.lines[line.key] || player) === 1,
              'text-rose-500': (gameState.lines[line.key] || player) === 2,
            }"
            :disabled="!isMyTurn() || !!gameState.lines[line.key]"
            :aria-label="line.label + (gameState.lines[line.key] ? ', player ' + gameState.lines[line.key] : '')"
            :style="{ top: line.top, left: line.left }"
            @click="makeMove(line.key)"
          >
            <span class="stroke pointer-events-none shrink-0"></span>
          </button>

          <!-- Render Dots -->
          <div
            v-for="dot in dots"
            :key="`dot-${dot.key}`"
            :id="`dot-${dot.key}`"
            class="absolute w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-none bg-neo-text neo-border-2 pointer-events-none"
            :style="{
              top: `${dot.r * 25}%`,
              left: `${dot.c * 25}%`,
              transform: 'translate(-50%, -50%)',
              zIndex: 20,
            }"
          ></div>
        </div>
      </div>
    </div>

    <!-- Footer Controls -->
    <div v-if="gameOver" class="w-full max-w-lg flex flex-col items-center justify-center py-3 motion-safe:animate-slide-up">
      <button
        @click="newGame"
        :disabled="ready"
        id="play-again-btn"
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
import type { DotsAndBoxesGameState as GameState } from '../../types/shared.js';

export default defineComponent({
  name: 'DotsAndBoxes',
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
        lines: {},
        boxes: {},
        scores: { player1: 0, player2: 0 },
        currentPlayer: 1,
        totalMoves: 0,
        players: [],
        winner: '',
      }
    );

    const game = useGame({
      socket: props.socket as any,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => !!gameState.value?.winner,
      lobbyRoute: '/dots-and-boxes/lobby',
    });

    const confetti = useConfetti();

    watch(() => props.initialGameState, (state) => {
      if (state) gameState.value = state;
    });
    watch(() => gameState.value.winner, (winner, previous) => {
      if (winner && !previous && gameState.value.scores.player1 !== gameState.value.scores.player2
        && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) confetti.fire();
    });

    return { ...game, gameState };
  },
  computed: {
    gain() {
      return this.gameState.lastMove?.boxKeys?.length ?? 0;
    },
    lastOwner() {
      return this.gameState.lastMove && this.gameState.lines[this.gameState.lastMove.lineKey];
    },
    isValidGame() {
      return (
        this.roomKey
        && this.player
        && this.gameState.players
        && this.gameState.players.length >= 1
      );
    },
    gameOver() {
      return !!this.gameState.winner;
    },
    lines() {
      const lines = [];
      for (let r = 0; r <= 4; r++) {
        for (const vertical of [false, true]) {
          if (vertical && r === 4) continue;
          for (let c = 0; c < (vertical ? 5 : 4); c++) {
            lines.push({
              vertical,
              key: (vertical ? 'v-' : 'h-') + r + '-' + c,
              label: (vertical ? 'Vertical' : 'Horizontal') + ' line row ' + (r + 1) + ' column ' + (c + 1),
              top: (r + (vertical ? 0.5 : 0)) * 25 + '%',
              left: (c + (vertical ? 0 : 0.5)) * 25 + '%',
            });
          }
        }
      }
      return lines;
    },
    // Generate dots (5x5 grid)
    dots() {
      const dots = [];
      for (let r = 0; r <= 4; r++) {
        for (let c = 0; c <= 4; c++) {
          dots.push({ r, c, key: `${r}-${c}` });
        }
      }
      return dots;
    },
    // Generate boxes (4x4 grid)
    boxes() {
      const boxes = [];
      for (let r = 0; r <= 3; r++) {
        for (let c = 0; c <= 3; c++) {
          boxes.push({ r, c, key: `${r}-${c}` });
        }
      }
      return boxes;
    },
  },
  methods: {
    isMyTurn() {
      return (
        !this.gameOver
        && this.player === this.gameState.currentPlayer
        && this.gameState.players.length === 2
      );
    },
    makeMove(lineKey: string) {
      if (!this.isMyTurn()) return;
      if (this.gameState.lines[lineKey]) return; // already drawn
      this.socket.emit('make-move', { roomKey: this.roomKey, lineKey });
    },
    getBoxClass(boxKey: string) {
      const fresh = this.gameState.lastMove?.boxKeys?.includes(boxKey);
      return [
        this.gameState.boxes[boxKey] === 1
          ? 'bg-blue-500/20 text-blue-800 dark:text-blue-200'
          : 'bg-rose-500/20 text-rose-800 dark:text-rose-200',
        fresh && 'ring-4 ring-inset ring-yellow-400',
      ];
    },
  },
});
</script>

<style scoped>
/* Half a cell per target keeps perpendicular buttons separate at each dot. */
.edge {
  width: 12.5%;
  height: 12.5%;
  transform: translate(-50%, -50%);
  z-index: 10;
}
.stroke {
  width: 190%;
  height: 6px;
  background: currentColor;
}
.vertical .stroke { transform: rotate(90deg); }
.edge:not(.claimed) .stroke { opacity: 0.22; }
.edge:disabled:not(.claimed) .stroke { background: var(--color-neo-text); }
.latest .stroke {
  outline: 3px solid var(--color-yellow-400);
  outline-offset: 1px;
}
.edge:enabled:is(:focus-visible, :active) .stroke {
  opacity: 1;
  background: repeating-linear-gradient(to right, currentColor 0 8px, transparent 8px 12px);
}
@media (hover: hover) {
  .edge:enabled:hover .stroke {
    opacity: 1;
    background: repeating-linear-gradient(to right, currentColor 0 8px, transparent 8px 12px);
  }
}
</style>
