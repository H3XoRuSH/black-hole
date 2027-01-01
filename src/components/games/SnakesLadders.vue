<template>
  <div v-if="isValidGame"
    class="snakes-page flex-grow flex flex-col items-center min-h-full p-2 sm:p-4 pb-16 sm:pb-4 pb-safe select-none bg-transparent"
  >
    <!-- Custom Header section -->
    <div class="snakes-header w-full max-w-lg flex items-center justify-between gap-2 mb-2 flex-shrink-0">
      <button
        @click="isHowToPlayOpen = true"
        class="text-neo-text/70 hover:text-neo-muted transition-colors p-2 sm:p-1.5 min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 rounded-none flex items-center justify-center cursor-pointer neo-border-2 bg-white dark:bg-neo-card-bg shadow-sm flex-shrink-0 touch-manipulation"
        title="How to Play"
        aria-label="How to Play"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </button>

      <div class="flex flex-col items-center justify-center min-w-0 flex-1">
        <h1 class="text-lg sm:text-2xl font-black uppercase text-neo-text tracking-tight text-center leading-tight max-w-full">
          Snakes &amp; Ladders
        </h1>
        <span class="text-[10px] sm:text-xs text-neo-text/60 font-bold uppercase tracking-wider truncate max-w-full">
          {{ gameState.boardType }} ({{ gameState.gridSize }}x{{ gameState.gridSize }})
        </span>
      </div>

      <!-- Exit Button -->
      <router-link to="/menu"
        class="text-neo-text/70 hover:text-neo-accent transition-colors p-2 sm:p-1.5 min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 rounded-none flex items-center justify-center cursor-pointer neo-border-2 bg-white dark:bg-neo-card-bg shadow-sm flex-shrink-0 touch-manipulation"
        title="Leave Game"
        aria-label="Leave Game"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
      </router-link>
    </div>

    <!-- Active Turn / Outcome Banner -->
    <div class="w-full max-w-lg mb-2 flex-shrink-0 space-y-1.5">
      <div v-if="gameOver" class="text-center bg-green-500/20 neo-border-2 p-2.5 sm:p-3 text-neo-text font-black uppercase text-sm sm:text-base break-words animate-pop-in">
        👑 Game Over! {{ gameState.winner }} Wins!
      </div>
      <div v-else class="flex justify-between items-center gap-2 bg-white dark:bg-neo-card-bg p-2 sm:p-2.5 neo-border neo-shadow-sm text-xs sm:text-sm text-neo-text">
        <div class="flex items-center space-x-2 min-w-0 flex-1">
          <span
            class="w-3 h-3 rounded-full border border-black shrink-0 "
            :style="{ backgroundColor: getPlayerColor(displaySeat) }"
          ></span>
          <span class="font-extrabold uppercase truncate">{{ isAnimating ? 'Moving P' + roll?.move.player : 'Turn: ' + activePlayerName }}</span>
        </div>
        <div class="font-bold text-neo-text/60 shrink-0 whitespace-nowrap">
          You: <span class="font-black" :style="{ color: getPlayerColor(player) }">P{{ player }}</span>
        </div>
      </div>

      <!-- Compact Player Legend -->
      <div class="snakes-legend flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5">
        <div
          v-for="p in gameState.players"
          :key="'legend-' + p.player"
          class="flex items-center gap-1.5 px-2 py-1 border-2 border-black text-[11px] font-black shrink-0 bg-white dark:bg-neo-card-bg text-neo-text"
          :class="displaySeat === p.player && !gameOver ? 'bg-neo-secondary/30' : 'opacity-80'"
        >
          <span class="w-2.5 h-2.5 rounded-full border border-black shrink-0" :style="{ backgroundColor: getPlayerColor(p.player) }"></span>
          <span class="max-w-[100px] truncate">P{{ p.player }} {{ p.name }}</span>
          <span class="font-mono text-neo-text/60">#{{ localPositions[p.player] || 1 }}</span>
        </div>
      </div>
    </div>

    <!-- Main Board + Controls (Stacks vertically in portrait; side-by-side in short landscape) -->
    <div class="snakes-play-area flex-grow flex flex-col items-center justify-center w-full max-w-lg min-h-0 gap-3 py-1">
      <div class="snakes-board w-[min(100%,max(270px,calc(100dvh-360px)),460px)] aspect-square bg-white dark:bg-zinc-900 border-4 border-black neo-shadow-sm sm:neo-shadow relative select-none flex-shrink-0">

        <!-- Board Cells -->
        <div
          v-for="cell in cells"
          :key="cell"
          class="absolute border border-black/10 dark:border-white/10 grid place-items-center"
          :class="getCellBg(cell)"
          :style="getCellStyle(cell)"
        >
          <span class="number">{{ cell }}</span>
          <button v-if="stacks[cell]?.length > 2" class="stack"
            :aria-label="`Square ${cell}, ${stacks[cell].length} players. Show players`"
            @click="stackCell = cell; roster?.showModal()"
          >
            <span>×{{ stacks[cell].length }}</span>
          </button>
        </div>

        <!-- SVG overlay for Snakes and Ladders -->
        <svg
          class="absolute inset-0 w-full h-full pointer-events-none z-10 connectors"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <!-- Ladders -->
          <g v-for="(ladder, index) in renderedLadders" :key="'ladder-' + index" :class="{ used: roll?.move.to === ladder.bottom }">
            <!-- Left rail -->
            <line
              :x1="ladder.rail1.x1" :y1="ladder.rail1.y1"
              :x2="ladder.rail1.x2" :y2="ladder.rail1.y2"
              stroke="var(--color-neo-border)" stroke-width="1" stroke-linecap="round"
            />
            <!-- Right rail -->
            <line
              :x1="ladder.rail2.x1" :y1="ladder.rail2.y1"
              :x2="ladder.rail2.x2" :y2="ladder.rail2.y2"
              stroke="var(--color-neo-border)" stroke-width="1" stroke-linecap="round"
            />
            <!-- Rungs -->
            <line
              v-for="(rung, rIdx) in ladder.rungs" :key="rIdx"
              :x1="rung.x1" :y1="rung.y1"
              :x2="rung.x2" :y2="rung.y2"
              stroke="var(--color-neo-border)" stroke-width="0.7" stroke-linecap="round"
            />
          </g>

          <!-- Draw heads last so crossing snakes never hide a face. -->
          <g stroke="#271923" stroke-width="0.45" stroke-linejoin="round" fill="#f43f36">
            <g v-for="snake in renderedSnakes" :key="snake.head" :class="{ used: roll?.move.to === snake.head }" :transform="snake.transform">
              <path :d="snake.body" />
              <path :d="snake.markings" fill="#ffe58a" stroke="none" />
            </g>
            <g v-for="snake in renderedSnakes" :key="'head-' + snake.head" :class="{ used: roll?.move.to === snake.head }" :transform="snake.transform">
              <path d="M-1.9 0 H-3.25 L-4.15 -0.65 M-3.25 0 L-4.15 0.65"
                stroke="#c20f38" stroke-linecap="round" fill="none"
              />
              <path d="M1.6 -0.85 C2.4 -2.65 0 -2.5 -1.65 -1.35 Q-3 0 -1.65 1.35 C0 2.5 2.4 2.65 1.6 0.85" />
              <g v-for="side in [-1, 1]" :key="side" :transform="`scale(1 ${side})`">
                <circle cx="-0.45" cy="1.12" r="0.79" fill="white" stroke-width="0.24" />
                <circle cx="-0.65" cy="1.07" r="0.42" fill="#18111c" stroke="none" />
              </g>
            </g>
          </g>
        </svg>

        <template v-for="p in gameState.players" :key="p.player">
          <span v-if="stacks[localPositions[p.player] ?? 1].length <= 2"
            class="piece" :class="{ moving: isAnimating, active: p.player === displaySeat }"
            :style="pieceStyle(p.player)"
          >{{ p.player }}</span>
        </template>
        <dialog ref="roster" class="m-auto neo-border neo-shadow-sm bg-white dark:bg-neo-card-bg text-neo-text p-4 w-64 backdrop:bg-black/50">
          <h2 class="font-black mb-2">Square {{ stackCell }}</h2>
          <p v-for="p in stacks[stackCell]" :key="p.player" class="truncate font-bold">P{{ p.player }} · {{ p.name || 'Guest' }}</p>
          <button class="mt-3 w-full neo-border-2 font-black min-h-11" @click="roster?.close()">Close</button>
        </dialog>

      </div>

      <!-- Active Controls and Roll/Die Bar (Die on left so ChatBox FAB never covers it) -->
      <div class="snakes-controls w-full bg-white dark:bg-neo-card-bg neo-border neo-shadow-sm p-3 sm:p-4 flex items-center justify-between gap-3 sm:gap-4 flex-shrink-0">
        <p class="caption" aria-live="polite">{{ roll?.caption ?? `Land exactly on ${maxCell} to win` }}</p>
        <!-- Die Visualizer -->
        <div
          class="w-14 h-14 sm:w-20 sm:h-20 bg-white dark:bg-zinc-800 border-4 border-black shadow-[4px_4px_0px_#000] rounded-none p-2 sm:p-3 relative flex items-center justify-center flex-shrink-0"
        >
          <div class="grid grid-cols-3 grid-rows-3 w-full h-full pointer-events-none">
            <div :class="[showDot(1) ? 'bg-black dark:bg-white' : '', 'rounded-full w-2 h-2 sm:w-3.5 sm:h-3.5 justify-self-center self-center']"></div>
            <div class="w-2 h-2 sm:w-3.5 sm:h-3.5"></div>
            <div :class="[showDot(2) ? 'bg-black dark:bg-white' : '', 'rounded-full w-2 h-2 sm:w-3.5 sm:h-3.5 justify-self-center self-center']"></div>

            <div :class="[showDot(3) ? 'bg-black dark:bg-white' : '', 'rounded-full w-2 h-2 sm:w-3.5 sm:h-3.5 justify-self-center self-center']"></div>
            <div :class="[showDot(4) ? 'bg-black dark:bg-white' : '', 'rounded-full w-2 h-2 sm:w-3.5 sm:h-3.5 justify-self-center self-center']"></div>
            <div :class="[showDot(5) ? 'bg-black dark:bg-white' : '', 'rounded-full w-2 h-2 sm:w-3.5 sm:h-3.5 justify-self-center self-center']"></div>

            <div :class="[showDot(6) ? 'bg-black dark:bg-white' : '', 'rounded-full w-2 h-2 sm:w-3.5 sm:h-3.5 justify-self-center self-center']"></div>
            <div class="w-2 h-2 sm:w-3.5 sm:h-3.5"></div>
            <div :class="[showDot(7) ? 'bg-black dark:bg-white' : '', 'rounded-full w-2 h-2 sm:w-3.5 sm:h-3.5 justify-self-center self-center']"></div>
          </div>
        </div>

        <!-- Roll Button & Status -->
        <div class="flex-grow min-w-0 text-left">
          <button
            v-if="!gameOver"
            @click="rollDie"
            :disabled="!socket.connected || !isMyTurn || isAnimating || rolling"
            class="w-full min-h-12 dark:enabled:text-black bg-neo-accent hover:bg-neo-accent/90 disabled:bg-gray-300 dark:disabled:bg-slate-700 text-neo-text font-black py-3 px-4 sm:px-5 border-3 border-black rounded-none shadow-[3px_3px_0px_#000] disabled:shadow-none hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#000] active:translate-y-[3px] active:shadow-none transition-all duration-75 cursor-pointer text-sm sm:text-base uppercase flex items-center justify-center space-x-2 touch-manipulation"
          >
            <span v-if="rolling">Rolling...</span>
            <span v-else-if="isAnimating">Moving...</span>
            <span v-else-if="isMyTurn">{{ gameState.lastRollWasSix ? 'Roll again · 6' : 'Roll die' }}</span>
            <span v-else>{{ gameState.lastRollWasSix ? 'P' + gameState.currentPlayer + ' rolls again' : 'Waiting for turn' }}</span>
          </button>

          <button
            v-else
            @click="newGame"
            :disabled="ready"
            class="w-full min-h-12 bg-neo-secondary hover:bg-neo-secondary/90 disabled:bg-gray-300 dark:disabled:bg-slate-700 text-neo-text font-black py-3 px-4 sm:px-5 border-3 border-black rounded-none shadow-[3px_3px_0px_#000] disabled:shadow-none hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#000] active:translate-y-[3px] active:shadow-none transition-all duration-75 cursor-pointer text-sm sm:text-base uppercase flex items-center justify-center space-x-2 touch-manipulation"
          >
            <WaitingIndicator v-if="ready" />
            <span v-else>🎮 Play Again</span>
          </button>

        </div>
      </div>
    </div>

    <!-- How to Play Modal -->
    <HowToPlayModal :is-open="isHowToPlayOpen" game-id="snakes-ladders" @close="isHowToPlayOpen = false" />

  </div>
</template>

<script lang="ts">
import { describeRoll } from '../../utils/snakesLadders.js';
import { computed, defineComponent, PropType, ref } from 'vue';
import { Socket } from 'socket.io-client';
import { useGame } from '../../composables/useGame.js';
import { useConfetti } from '../../composables/useConfetti.js';
import type { SnakesLaddersGameState as GameState } from '../../types/shared.js';
import WaitingIndicator from '../ui/WaitingIndicator.vue';
import HowToPlayModal from '../modals/HowToPlayModal.vue';

export default defineComponent({
  name: 'SnakesLadders',
  components: { WaitingIndicator, HowToPlayModal },
  emits: ['update-connection-status', 'update-player', 'update-room-key'],
  props: {
    socket: { type: Object as PropType<Socket>, required: true },
    player: { type: Number, required: true },
    roomKey: { type: String, required: true },
    initialGameState: { type: Object as PropType<GameState>, required: true },
    connectionStatus: String,
  },
  setup(props) {
    const gameState = ref(props.initialGameState);
    const isHowToPlayOpen = ref(false);
    const rolling = ref(false);
    const isAnimating = ref(false);
    const localPositions = ref({ ...gameState.value.positions });
    const stackCell = ref(0);
    const roster = ref<HTMLDialogElement>();
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const confetti = useConfetti();
    const roll = computed(() => describeRoll(gameState.value));
    const queue: GameState[] = [];
    let latest = props.initialGameState;
    let timer: ReturnType<typeof setTimeout>;

    function settle() {
      clearTimeout(timer);
      queue.length = 0;
      isAnimating.value = false;
      gameState.value = latest;
      localPositions.value = { ...latest.positions };
      confetti.cleanup();
    }

    function playNext() {
      const state = queue.shift();
      if (!state) {
        isAnimating.value = false;
        gameState.value = latest;
        if (latest.winner) confetti.fire();
        return;
      }
      gameState.value = state;
      const path = roll.value;
      if (!path || (localPositions.value[path.move.player] ?? 1) !== path.move.from) {
        settle();
        return;
      }
      isAnimating.value = true;
      const positions = state.positions;
      const { player, snakeOrLadder, finalTo } = path.move;
      const steps = [...path.steps];
      if (snakeOrLadder) steps.push(finalTo);
      let index = 0;
      function advance() {
        if (index === steps.length) {
          localPositions.value = { ...positions };
          playNext();
          return;
        }
        localPositions.value[player] = steps[index++];
        const jumping = snakeOrLadder && index >= steps.length - 1;
        timer = setTimeout(advance, jumping ? 420 : 165);
      }
      timer = setTimeout(advance, 150);
    }

    function clearPending() {
      rolling.value = false;
    }

    function restore({ gameState: state }: { gameState: GameState }) {
      latest = state;
      clearPending();
      settle();
    }

    const game = useGame({
      socket: props.socket,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => !!latest.winner,
      lobbyRoute: '/snakes-ladders/lobby',
      onMounted() {
        motion.addEventListener('change', settle);
        props.socket.on('invalid-move', clearPending);
        props.socket.on('reconnect-success', restore);
      },
      onBeforeUnmount() {
        motion.removeEventListener('change', settle);
        props.socket.off('invalid-move', clearPending);
        props.socket.off('reconnect-success', restore);
        settle();
      },
      onGameState(state: GameState, { setReady }) {
        const delta = state.totalMoves - latest.totalMoves;
        latest = state;
        if (delta === 0 && state.totalMoves > 0) {
          if (!isAnimating.value) gameState.value = state;
          return;
        }
        clearPending();
        roster.value?.close();
        if (!state.totalMoves) setReady(false);
        if (delta !== 1 || motion.matches || !state.totalMoves) {
          settle();
          return;
        }
        queue.push(state);
        if (!isAnimating.value) playNext();
      },
    });

    const stacks = computed(() => {
      const groups: Record<number, GameState['players']> = {};
      for (const p of [...gameState.value.players].sort((a, b) => a.player - b.player)) {
        const square = localPositions.value[p.player] ?? 1;
        (groups[square] ??= []).push(p);
      }
      return groups;
    });

    return {
      ...game,
      gameState, isHowToPlayOpen, rolling, isAnimating, localPositions,
      roll, stacks, roster, stackCell,
    };
  },
  computed: {
    isValidGame(): boolean {
      return !!(this.gameState && this.gameState.players);
    },
    gameOver(): boolean {
      return !!this.gameState.winner && !this.isAnimating;
    },
    maxCell(): number {
      return this.gameState.gridSize * this.gameState.gridSize;
    },
    cells(): number[] {
      // Return list of numbers from maxCell down to 1 so bottom is row 0
      const cellsArr: number[] = [];
      for (let i = this.maxCell; i >= 1; i--) {
        cellsArr.push(i);
      }
      return cellsArr;
    },
    displaySeat(): number {
      return this.isAnimating && this.roll ? this.roll.move.player : this.gameState.currentPlayer;
    },
    isMyTurn(): boolean {
      return this.gameState.currentPlayer === this.player;
    },
    activePlayerName(): string {
      const activeP = this.gameState.players.find((p) => p.player === this.gameState.currentPlayer);
      return activeP?.name || `Player ${this.gameState.currentPlayer}`;
    },
    // Generate absolute rail lines and steps for SVG drawing
    renderedLadders(): any[] {
      const list: any[] = [];
      Object.entries(this.gameState.ladders || {}).forEach(([bStr, tStr]) => {
        const bottom = Number(bStr);
        const top = Number(tStr);

        const c1 = this.getCellCoords(bottom);
        const c2 = this.getCellCoords(top);

        const dx = c2.x - c1.x;
        const dy = c2.y - c1.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len === 0) return;

        const px = -dy / len;
        const py = dx / len;
        const width = 1.3; // ladder width in SVG percentage units

        // Compute rails
        const rail1 = {
          x1: c1.x + px * width, y1: c1.y + py * width,
          x2: c2.x + px * width, y2: c2.y + py * width,
        };
        const rail2 = {
          x1: c1.x - px * width, y1: c1.y - py * width,
          x2: c2.x - px * width, y2: c2.y - py * width,
        };

        // Compute rungs
        const rungs: any[] = [];
        const numRungs = Math.max(3, Math.floor(len / 4.5));
        for (let j = 1; j < numRungs; j++) {
          const t = j / numRungs;
          const rx = c1.x + dx * t;
          const ry = c1.y + dy * t;
          rungs.push({
            x1: rx + px * width, y1: ry + py * width,
            x2: rx - px * width, y2: ry - py * width,
          });
        }

        list.push({ bottom, rail1, rail2, rungs });
      });
      return list;
    },
    renderedSnakes() {
      return Object.entries(this.gameState.snakes || {}).map(([head, tail]) => {
        const start = this.getCellCoords(Number(head));
        const end = this.getCellCoords(Number(tail));
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        // Work in ten units per square, with the tail along the local x-axis.
        const scale = 10 / this.gameState.gridSize;
        const length = Math.hypot(dx, dy) / scale;
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;
        const transform = `translate(${start.x} ${start.y}) rotate(${angle}) scale(${scale})`;
        const waves = Math.max(1.5, length / 19);
        const amplitude = Math.min(2.8, length * 0.09);
        const offset = (t: number) => amplitude * Math.sin(Math.PI * t) * Math.sin(2 * Math.PI * waves * t);

        // Trace both edges, narrowing the last third to a point.
        const upper = [];
        const lower = [];
        const steps = Math.ceil(waves * 32);
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = length * t;
          const y = offset(t);
          const radius = 1.07 * Math.min(1, (1 - t) * 3);
          upper.push(`${x} ${y - radius}`);
          lower.push(`${x} ${y + radius}`);
        }
        const body = `M${upper.join(' L')} L${lower.reverse().join(' L')} Z`;

        let markings = '';
        for (let x = 3.5; x < length * 0.78; x += 3.2) {
          const y = offset(x / length);
          markings += `M${x - 0.95} ${offset((x - 0.95) / length)} L${x} ${y - 0.68} L${x + 0.95} ${offset((x + 0.95) / length)} L${x} ${y + 0.68} Z`;
        }
        return { head, transform, body, markings };
      });
    },
  },
  methods: {
    rollDie() {
      if (!this.socket.connected || !this.isMyTurn || this.isAnimating || this.rolling || this.gameOver) return;
      this.rolling = true;

      this.socket.emit('make-move', {
        roomKey: this.roomKey,
        action: 'roll',
      });
    },
    getCellCoords(cell: number) {
      const N = this.gameState.gridSize;
      const r = Math.floor((cell - 1) / N);
      const isEvenRow = r % 2 === 0;
      const c = isEvenRow ? (cell - 1) % N : N - 1 - ((cell - 1) % N);

      // Coordinates in percentage (0 to 100)
      const x = ((c + 0.5) / N) * 100;
      const y = 100 - ((r + 0.5) / N) * 100;
      return { x, y, r, c };
    },
    pieceStyle(seat: number) {
      const cell = this.localPositions[seat] ?? 1;
      const { x, y } = this.getCellCoords(cell);
      const offset = (this.stacks[cell][0].player === seat ? -33 : 33) / this.gameState.gridSize;
      return {
        left: `${x + offset}%`, top: `${y + offset}%`,
        backgroundColor: this.getPlayerColor(seat),
        width: `${34 / this.gameState.gridSize}%`,
      };
    },
    getCellStyle(cell: number) {
      const N = this.gameState.gridSize;
      const r = Math.floor((cell - 1) / N);
      const isEvenRow = r % 2 === 0;
      const c = isEvenRow ? (cell - 1) % N : N - 1 - ((cell - 1) % N);

      return {
        width: `${100 / N}%`,
        height: `${100 / N}%`,
        left: `${(c / N) * 100}%`,
        bottom: `${(r / N) * 100}%`,
      };
    },
    getCellBg(cell: number): string {
      // Vibrant pastel shades alternated
      const colors = [
        'bg-[#fed7aa] dark:bg-amber-950/20', // Orange-100
        'bg-[#fef08a] dark:bg-yellow-950/20', // Yellow-100
        'bg-[#bbf7d0] dark:bg-emerald-950/20', // Green-100
        'bg-[#bfdbfe] dark:bg-blue-950/20', // Blue-100
        'bg-[#fbcfe8] dark:bg-pink-950/20', // Pink-100
        'bg-[#ddd6fe] dark:bg-violet-950/20', // Violet-100
      ];
      // Alternate row colors slightly to make rows stand out
      const N = this.gameState.gridSize;
      const r = Math.floor((cell - 1) / N);
      return colors[(cell + r) % colors.length];
    },
    showDot(dotIndex: number): boolean {
      const val = this.gameState.lastRoll || 1;
      if (dotIndex === 4) return val === 1 || val === 3 || val === 5;
      if (dotIndex === 1) return val === 4 || val === 5 || val === 6;
      if (dotIndex === 2) return val === 2 || val === 3 || val === 4 || val === 5 || val === 6;
      if (dotIndex === 3) return val === 6;
      if (dotIndex === 5) return val === 6;
      if (dotIndex === 6) return val === 2 || val === 3 || val === 4 || val === 5 || val === 6;
      if (dotIndex === 7) return val === 4 || val === 5 || val === 6;
      return false;
    },
    getPlayerColor(playerNum: number): string {
      const colors = [
        '#3b82f6', // Blue
        '#ef4444', // Red
        '#10b981', // Green
        '#f59e0b', // Yellow
        '#a855f7', // Purple
        '#f97316', // Orange
        '#ec4899', // Pink
        '#14b8a6', // Teal
      ];
      return colors[(playerNum - 1) % colors.length];
    },
  },
});
</script>

<style scoped>
.snakes-board { container-type: inline-size; }
.number {
  z-index: 11;
  font: 900 clamp(9px, 2.7cqw, 13px)/1 system-ui;
  color: #171423;
  -webkit-text-stroke: 2px #ffffffba;
  paint-order: stroke fill;
}
:global(.dark .snakes-board .number) {
  color: white;
  -webkit-text-stroke-color: #10101b;
}
.connectors g[transform]:not(.used), .connectors > g:not([stroke], .used) { opacity: .52; }
.connectors .used {
  filter: drop-shadow(0 0 2px #ffce00);
}
.piece, .stack span {
  position: absolute;
  z-index: 20;
  border-radius: 50%;
  border: 1px solid black;
  display: grid;
  place-items: center;
  font: 900 clamp(8px, 2.4cqw, 12px)/1 system-ui;
  color: white;
  text-shadow: 0 1px 2px black;
  pointer-events: none;
}
.piece { aspect-ratio: 1; transform: translate(-50%, -50%); }
.piece.active { box-shadow: 0 0 0 2px #ffda29; z-index: 21; }
.piece.moving { transition: left 145ms linear, top 145ms linear; }
.stack {
  position: absolute;
  inset: -1px;
  z-index: 22;
  cursor: pointer;
}
.stack span {
  bottom: 0;
  right: 0;
  background: #221d35;
  border-radius: 4px;
  padding: 1px 2px;
}
@container (max-width: 310px) {
  .number:has(+ .stack) { transform: translateY(-3px); }
  .stack span {
    bottom: -1px;
    padding: 0 2px;
    border: 0;
    background: #ffda29;
    color: #171423;
    text-shadow: none;
  }
}
.stack:focus-visible { outline: 3px solid #1661ef; }
.snakes-controls {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px 14px;
}
.caption {
  grid-column: 1 / -1;
  text-align: center;
  font-size: clamp(12px, 3.5vw, 15px);
  font-weight: 850;
  font-variant-numeric: tabular-nums;
}
@media (max-width: 680px) and (orientation: portrait) {
  .snakes-controls { padding-right: 4.75rem; }
  .caption { margin-right: -4rem; }
}
@media (prefers-reduced-motion: reduce) {
  .snakes-page * { transition: none; animation: none; }
}

@media (orientation: landscape) and (max-height: 540px) {
  .snakes-page {
    padding-block: 0.2rem;
  }

  .snakes-header span, .snakes-legend {
    display: none;
  }

  .snakes-play-area {
    flex-direction: row;
    max-width: 100%;
    align-items: center;
    justify-content: center;
  }

  .snakes-board {
    width: min(calc(100dvh - 134px), calc(100vw - 202px), 320px);
  }

  .snakes-controls {
    width: clamp(10rem, calc(100vw - 100dvh + 10px), 15rem);
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .snakes-controls > div:first-of-type {
    width: 56px;
    height: 56px;
    padding: 6px;
  }
  .snakes-controls > div:first-of-type .grid > div {
    width: 9px;
    height: 9px;
  }
  .snakes-controls > div:last-child {
    width: 100%;
  }
}
</style>
