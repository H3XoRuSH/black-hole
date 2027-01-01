<template>
  <div class="flex flex-col h-full min-h-0 bg-transparent select-none overflow-hidden" ref="rootEl">
    <!-- Cooperative Header Bar -->
    <header class="jigsaw-header w-full max-w-5xl mx-auto flex flex-col items-center justify-center px-3 sm:px-4 py-1.5 sm:py-3 flex-shrink-0">
      <!-- Top Title Bar -->
      <div class="w-full flex items-center justify-between gap-2 mb-1.5 sm:mb-2.5">
        <button
          type="button"
          @click="isHowToPlayOpen = true"
          class="text-neo-text/75 hover:text-neo-text transition-colors p-2 min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 rounded-none flex items-center justify-center cursor-pointer neo-border-2 bg-white dark:bg-neo-card-bg shadow-sm flex-shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neo-accent"
          title="How to Play"
          aria-label="How to Play"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>

        <div class="flex items-center justify-center space-x-2 min-w-0 flex-1">
          <div class="w-6 h-6 sm:w-7 sm:h-7 flex-shrink-0 text-indigo-500 dark:text-indigo-400" aria-hidden="true">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M5 7h4a2 2 0 1 1 4 0h4v4a2 2 0 1 1 0 4v4h-4a2 2 0 1 0-4 0H5v-4a2 2 0 1 0 0-4V7z" />
            </svg>
          </div>
          <h1 class="text-lg sm:text-2xl font-black uppercase text-neo-text tracking-tight text-center leading-tight truncate">
            Jigsaw Puzzle
          </h1>
          <span class="hidden sm:inline-flex items-center px-2 py-0.5 text-[11px] font-black uppercase border-2 border-black bg-neo-secondary/80 text-black shrink-0">
            {{ gameState.gridSize }}×{{ gameState.gridSize }}
          </span>
        </div>

        <router-link
          to="/menu"
          class="text-neo-text/75 hover:text-neo-accent transition-colors p-2 min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 rounded-none flex items-center justify-center cursor-pointer neo-border-2 bg-white dark:bg-neo-card-bg shadow-sm flex-shrink-0 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neo-accent"
          title="Leave Game"
          aria-label="Leave Game"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </router-link>
      </div>

      <!-- Cooperative Players status bar -->
      <div class="jigsaw-team w-full bg-white dark:bg-neo-card-bg p-1.5 sm:p-2 neo-border neo-shadow-sm flex flex-nowrap sm:flex-wrap items-center justify-start sm:justify-center gap-1.5 sm:gap-2 text-neo-text rounded-none overflow-x-auto">
        <div class="text-[11px] font-black uppercase tracking-wider text-neo-text/60 mr-0.5 shrink-0">Team:</div>
        <div
          v-for="p in gameState.players"
          :key="p.player"
          class="flex items-center space-x-1.5 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-none text-xs font-black border-2 border-black bg-white dark:bg-slate-800 shrink-0"
          :class="{ 'ring-2 ring-neo-accent': p.id === mySocketId }"
        >
          <span
            class="w-2.5 h-2.5 rounded-full border border-black shrink-0"
            :class="getPlayerDotClass(p.player)"
            aria-hidden="true"
          ></span>
          <span class="text-[10px] font-mono font-black px-1 bg-black text-white leading-tight">P{{ p.player }}</span>
          <span class="max-w-[90px] sm:max-w-[130px] truncate">{{ p.name || `Player ${p.player}` }}</span>
          <span
            v-if="isPlayerHoldingPiece(p.id)"
            class="text-[10px] font-black uppercase px-1 border border-black bg-neo-secondary text-black leading-tight"
          >
            Holding
          </span>
        </div>
      </div>

      <!-- Connection Status banner -->
      <div
        v-if="connectionStatus"
        role="status"
        class="w-full mt-1.5 bg-neo-secondary/20 neo-border-2 text-neo-text rounded-none p-2 text-xs sm:text-sm font-bold flex items-center justify-center space-x-2"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <span>{{ connectionStatus }}</span>
      </div>
    </header>

    <!-- Main workspace -->
    <div class="jigsaw-main flex flex-col flex-1 gap-2 sm:gap-3 px-2 sm:px-4 pb-2 overflow-hidden min-h-0 max-w-5xl w-full mx-auto">
      <!-- Compact mobile stats bar (visible below md) -->
      <div class="flex md:hidden items-center justify-between gap-2 bg-white dark:bg-neo-card-bg neo-border-2 px-2.5 py-1.5 text-xs font-black uppercase flex-shrink-0">
        <span class="truncate">
          Solved <strong class="text-orange-600 dark:text-orange-400 font-mono">{{ placedCount }}/{{ totalCount }}</strong>
        </span>
        <span class="font-mono text-neo-text shrink-0" aria-label="Elapsed time">
          {{ dynamicTimeDisplay }}
        </span>
      </div>

      <!-- Board + Side HUD row -->
      <div class="flex-1 flex flex-col md:flex-row items-center md:items-stretch justify-center gap-3 min-h-0 min-w-0 overflow-hidden">
        <!-- Puzzle Board -->
        <div class="flex-grow flex items-center justify-center min-h-0 min-w-0 w-full overflow-hidden" ref="boardWrapper">
          <div class="relative border-4 border-neo-border bg-slate-100 dark:bg-slate-900 overflow-hidden shadow-inner">
            <div
              ref="boardContainer"
              class="relative touch-none"
              :class="{ 'cursor-pointer': isSelectedOwned }"
              :style="boardContainerStyle"
            >
              <!-- Restored seamless full picture on completion -->
              <template v-if="gameState.status === 'finished'">
                <img
                  v-if="imageUrl"
                  :src="imageUrl"
                  alt="Completed jigsaw puzzle"
                  class="w-full h-full object-cover block select-none pointer-events-none"
                  draggable="false"
                />
              </template>

              <!-- Active board grid and pieces -->
              <template v-else>
                <!-- Interactive / visual background grid cells -->
                <div
                  class="absolute inset-0 grid"
                  :style="{
                    gridTemplateColumns: `repeat(${gameState.gridSize}, 1fr)`,
                    gridTemplateRows: `repeat(${gameState.gridSize}, 1fr)`
                  }"
                >
                  <button
                    v-for="cell in gridCells"
                    :key="`cell-${cell.row}-${cell.col}`"
                    type="button"
                    :disabled="!isSelectedOwned"
                    :tabindex="isSelectedOwned ? 0 : -1"
                    :aria-label="`Row ${cell.row + 1}, Column ${cell.col + 1}${isCellOccupied(cell.row, cell.col) ? ' (occupied)' : ''}`"
                    @click="onBoardCellActivate(cell.row, cell.col)"
                    class="border-r border-b border-black/15 dark:border-white/15 box-border bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neo-accent"
                    :class="{
                      'cursor-pointer [@media(hover:hover)]:hover:bg-neo-secondary/25': isSelectedOwned && !isCellOccupied(cell.row, cell.col),
                      'cursor-pointer [@media(hover:hover)]:hover:bg-rose-500/20': isSelectedOwned && isCellOccupied(cell.row, cell.col),
                      'pointer-events-none': !isSelectedOwned,
                    }"
                  ></button>
                </div>

                <!-- Board snap target helper -->
                <div
                  v-if="snapHint"
                  class="absolute pointer-events-none z-30 border-2 border-dashed flex items-center justify-center transition-all duration-75"
                  :class="snapHint.occupied ? 'border-rose-500 bg-rose-500/20' : 'border-orange-500 bg-orange-500/15'"
                  :style="{
                    left: (snapHint.col * cellPx) + 'px',
                    top: (snapHint.row * cellPx) + 'px',
                    width: cellPx + 'px',
                    height: cellPx + 'px',
                  }"
                >
                  <span
                    class="text-xs font-black px-1 bg-black/80 text-white leading-tight"
                    aria-hidden="true"
                  >
                    {{ snapHint.occupied ? '↩' : '+' }}
                  </span>
                </div>

                <!-- Rendered pieces currently on the board (solved vs movable) -->
                <button
                  v-for="piece in boardPieces"
                  :key="piece.id"
                  type="button"
                  :disabled="piece.placed || isLockedByOther(piece)"
                  :tabindex="piece.placed || isLockedByOther(piece) ? -1 : 0"
                  :aria-label="boardPieceAriaLabel(piece)"
                  :title="boardPieceAriaLabel(piece)"
                  class="absolute p-0 box-border motion-safe:animate-pop-in touch-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neo-accent"
                  :class="{
                    'cursor-grab active:cursor-grabbing border-2 border-dashed border-amber-500 dark:border-amber-300 shadow-[0_2px_8px_rgba(0,0,0,0.35)] z-20 [@media(hover:hover)]:hover:brightness-105': !piece.placed && !isLockedByOther(piece),
                    'cursor-default border border-black/10 dark:border-white/15 z-10': piece.placed,
                    'opacity-60 cursor-not-allowed z-20': isLockedByOther(piece),
                    'pointer-events-none': isSelectedOwned,
                    'ring-4 ring-neo-accent z-30': selectedPieceId === piece.id,
                    'ring-2 ring-orange-500 z-30': piece.lockedBy === mySocketId && selectedPieceId !== piece.id,
                  }"
                  :style="boardPieceStyle(piece)"
                  @pointerdown="onPiecePointerDown($event, piece, false)"
                  @click.stop="onPieceTap(piece)"
                >
                  <!-- Movable (misplaced) non-color indicator -->
                  <span
                    v-if="!piece.placed && !isLockedByOther(piece)"
                    aria-hidden="true"
                    class="absolute top-0.5 left-0.5 px-1 text-[9px] leading-tight font-black bg-black/80 text-amber-300 border border-amber-300/70 pointer-events-none"
                  >
                    ⇄
                  </span>

                  <!-- Seat label overlay when held by another player -->
                  <span
                    v-if="isLockedByOther(piece)"
                    class="absolute inset-0 flex items-center justify-center bg-black/45 pointer-events-none"
                  >
                    <span class="inline-flex items-center gap-1 px-1.5 py-0.5 bg-black/90 text-white border border-white/70 text-[10px] font-black leading-none">
                      <span
                        class="w-2 h-2 rounded-full border border-white/60 shrink-0"
                        :class="getLockHolder(piece)?.dotClass"
                        aria-hidden="true"
                      ></span>
                      <span>{{ getLockHolder(piece)?.label }}</span>
                    </span>
                  </span>
                </button>
              </template>
            </div>
          </div>
        </div>

        <!-- Side HUD Panel beside the board (desktop md+) -->
        <aside class="hidden md:flex flex-col justify-between gap-3 w-56 shrink-0 bg-white dark:bg-neo-card-bg neo-border neo-shadow-sm p-3 text-neo-text">
          <div class="flex flex-col gap-3">
            <!-- Solved Count -->
            <div class="border-2 border-black p-2.5 bg-neo-bg/50 dark:bg-slate-800/60">
              <div class="text-[10px] font-black uppercase tracking-wider text-neo-text/60">Solved</div>
              <div class="flex items-baseline justify-between mt-0.5">
                <span class="text-2xl font-black font-mono text-orange-600 dark:text-orange-400">
                  {{ placedCount }}<span class="text-base text-neo-text/50">/{{ totalCount }}</span>
                </span>
                <span class="text-xs font-black font-mono text-neo-text/70">{{ Math.round(progressPct) }}%</span>
              </div>
              <div class="w-full h-2 bg-black/15 dark:bg-white/15 border border-black mt-1.5 overflow-hidden">
                <div class="h-full bg-orange-500 transition-all duration-300" :style="{ width: progressPct + '%' }"></div>
              </div>
            </div>

            <!-- Elapsed Time -->
            <div class="border-2 border-black p-2.5 bg-neo-bg/50 dark:bg-slate-800/60">
              <div class="text-[10px] font-black uppercase tracking-wider text-neo-text/60">
                {{ gameState.status === 'finished' ? 'Final Time' : 'Elapsed Time' }}
              </div>
              <div class="text-2xl font-black font-mono text-neo-text mt-0.5">
                {{ dynamicTimeDisplay }}
              </div>
              <div class="text-[10px] font-bold text-neo-text/60 mt-0.5">
                {{ gameState.totalMoves }} {{ gameState.totalMoves === 1 ? 'drop' : 'drops' }}
              </div>
            </div>

            <!-- Legend for piece states -->
            <div v-if="gameState.status !== 'finished'" class="text-[11px] font-bold text-neo-text/75 space-y-1.5 pt-1 border-t-2 border-black/10 dark:border-white/15">
              <div class="flex items-center gap-2">
                <span class="w-4 h-4 border-2 border-dashed border-amber-500 bg-amber-500/15 inline-flex items-center justify-center text-[8px] font-black shrink-0" aria-hidden="true">⇄</span>
                <span>Movable (wrong spot)</span>
              </div>
              <div class="flex items-center gap-2">
                <span class="w-4 h-4 border border-black/30 bg-emerald-500/20 inline-block shrink-0" aria-hidden="true"></span>
                <span>Solved (locked)</span>
              </div>
            </div>
          </div>

          <!-- Desktop Completion Controls (keeps completed picture unobstructed) -->
          <div v-if="gameState.status === 'finished'" class="border-t-2 border-black pt-3 flex flex-col gap-2">
            <div class="text-center">
              <div class="text-sm font-black uppercase text-emerald-600 dark:text-emerald-400">Puzzle Complete!</div>
              <p class="text-xs font-bold text-neo-text/70 mt-0.5">
                Shared time: <strong class="font-mono text-neo-text">{{ elapsedDisplay }}</strong>
              </p>
            </div>
            <WaitingIndicator v-if="ready" />
            <button
              v-else
              type="button"
              @click="newGame"
              class="w-full neo-btn bg-neo-secondary text-black font-black uppercase py-2.5 text-xs tracking-wider cursor-pointer"
            >
              Play Again
            </button>
          </div>
        </aside>
      </div>

      <!-- Mobile Completion Bar (replaces tray so full picture stays unobstructed) -->
      <div
        v-if="gameState.status === 'finished'"
        class="flex md:hidden items-center justify-between gap-3 bg-white dark:bg-neo-card-bg neo-border neo-shadow-sm px-3 py-2.5 pr-16 pb-[max(0.625rem,var(--safe-area-bottom))] flex-shrink-0"
      >
        <div class="min-w-0">
          <div class="text-sm font-black uppercase text-emerald-600 dark:text-emerald-400 leading-tight">
            Puzzle Complete!
          </div>
          <div class="text-xs font-bold text-neo-text/75">
            Time <strong class="font-mono text-neo-text">{{ elapsedDisplay }}</strong> · {{ gameState.totalMoves }} drops
          </div>
        </div>
        <WaitingIndicator v-if="ready" class="shrink-0" />
        <button
          v-else
          type="button"
          @click="newGame"
          class="neo-btn bg-neo-secondary text-black font-black uppercase px-4 py-2 text-xs tracking-wider shrink-0 cursor-pointer touch-manipulation"
        >
          Play Again
        </button>
      </div>

      <!-- Piece Tray (hidden on completion; scrolls independently of piece drag) -->
      <div
        v-if="gameState.status !== 'finished'"
        class="jigsaw-tray w-full flex-shrink-0 flex flex-col gap-1.5 p-2 sm:p-3 pb-[max(0.625rem,var(--safe-area-bottom))] bg-white dark:bg-neo-card-bg neo-border shadow-sm"
      >
        <div class="flex items-center justify-between gap-2 text-[10px] sm:text-xs font-black uppercase tracking-wider text-neo-text/70 px-1">
          <span v-if="selectedPieceId !== null && !isSelectedOwned" class="text-amber-600 dark:text-amber-400 truncate">
            Claiming piece…
          </span>
          <span v-else-if="isSelectedOwned" class="text-neo-accent truncate">
            Tap or select a board cell to place
          </span>
          <span v-else class="truncate">
            Tray · {{ unplacedPieces.length }} {{ unplacedPieces.length === 1 ? 'piece' : 'pieces' }}
            <span v-if="movableBoardCount > 0" class="text-amber-600 dark:text-amber-400">
              · {{ movableBoardCount }} movable on board
            </span>
          </span>

          <button
            v-if="selectedPieceId !== null"
            type="button"
            @click="clearSelectedPiece"
            class="px-2.5 py-0.5 min-h-7 border-2 border-black bg-neo-secondary text-black text-[10px] font-black uppercase shrink-0 cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neo-accent"
          >
            Cancel
          </button>
          <div v-else class="hidden sm:block w-36 h-1.5 bg-neo-border/30 border border-black/30 overflow-hidden shrink-0">
            <div class="h-full bg-orange-500 transition-all duration-300" :style="{ width: progressPct + '%' }"></div>
          </div>
        </div>

        <div
          ref="trayList"
          @wheel="onTrayWheel"
          class="jigsaw-tray-list w-full flex flex-row items-center gap-2.5 sm:gap-3.5 overflow-x-auto overflow-y-hidden py-1.5 sm:py-2 px-1 pr-16 sm:pr-20 border-t border-black/10 dark:border-white/15 scrollbar-thin"
          style="min-height: 76px;"
        >
          <div
            v-if="sortedTrayPieces.length === 0"
            class="text-xs font-bold text-neo-text/60 px-2 py-3"
          >
            All remaining pieces are on the board — move dashed pieces into place.
          </div>
          <button
            v-for="piece in sortedTrayPieces"
            :key="piece.id"
            type="button"
            :disabled="isLockedByOther(piece)"
            :aria-label="trayPieceAriaLabel(piece)"
            :title="trayPieceAriaLabel(piece)"
            class="relative p-0 box-border border-2 border-black dark:border-white/50 shadow-[2px_2px_0px_0px_rgba(0,0,0,0.45)] flex-shrink-0 transition-transform duration-100 touch-pan-x focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-neo-accent"
            :class="{
              'cursor-grab active:cursor-grabbing [@media(hover:hover)]:hover:scale-[1.04]': !isLockedByOther(piece),
              'opacity-55 cursor-not-allowed': isLockedByOther(piece),
              'ring-4 ring-neo-accent scale-105': selectedPieceId === piece.id,
              'ring-2 ring-orange-500': piece.lockedBy === mySocketId && selectedPieceId !== piece.id,
              'opacity-30': draggingPieceId === piece.id,
            }"
            :style="trayPieceStyle(piece)"
            @pointerdown="onPiecePointerDown($event, piece, true)"
            @click.stop="onPieceTap(piece)"
          >
            <!-- Seat label overlay when held by another player -->
            <span
              v-if="isLockedByOther(piece)"
              class="absolute inset-0 flex items-center justify-center bg-black/45 pointer-events-none"
            >
              <span class="inline-flex items-center gap-1 px-1.5 py-0.5 bg-black/90 text-white border border-white/70 text-[10px] font-black leading-none">
                <span
                  class="w-2 h-2 rounded-full border border-white/60 shrink-0"
                  :class="getLockHolder(piece)?.dotClass"
                  aria-hidden="true"
                ></span>
                <span>{{ getLockHolder(piece)?.label }}</span>
              </span>
            </span>

            <!-- Pending/Owned indicator when selected -->
            <span
              v-else-if="selectedPieceId === piece.id"
              class="absolute bottom-0.5 right-0.5 px-1 bg-neo-accent text-white text-[9px] font-black uppercase leading-tight pointer-events-none"
            >
              {{ isSelectedOwned ? 'Held' : '…' }}
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- How to Play Modal -->
    <HowToPlayModal
      :is-open="isHowToPlayOpen"
      game-id="jigsaw"
      @close="isHowToPlayOpen = false"
    />

    <!-- Floating drag ghost for unified mouse & touch drag -->
    <div
      v-if="dragPiece"
      class="fixed pointer-events-none z-[9999] border-2 shadow-xl"
      :class="isOwnedByMe(dragPiece.id) ? 'border-orange-500' : 'border-amber-300 opacity-80'"
      :style="dragGhostStyle"
    ></div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, onMounted, onUnmounted, watch } from 'vue';
import type { Socket } from 'socket.io-client';
import type { JigsawGameState, JigsawPiece } from '@/types/shared';
import WaitingIndicator from '@/components/ui/WaitingIndicator.vue';
import HowToPlayModal from '@/components/modals/HowToPlayModal.vue';
import { useGame } from '@/composables/useGame';
import { useConfetti } from '@/composables/useConfetti';

const TOUCH_Y_OFFSET = 56;

function formatDuration(ms: number): string {
  const safeMs = Math.max(0, ms);
  const s = Math.floor(safeMs / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

export default defineComponent({
  name: 'Jigsaw',
  components: { WaitingIndicator, HowToPlayModal },
  emits: ['update-connection-status', 'update-player', 'update-room-key'],
  props: {
    socket: { type: Object as PropType<Socket>, required: true },
    player: { type: Number, required: true },
    roomKey: { type: String, required: true },
    initialGameState: { type: Object as PropType<JigsawGameState>, required: true },
    connectionStatus: { type: String, default: '' },
  },

  setup(props) {
    const gameState = ref<JigsawGameState>(props.initialGameState || {
      status: 'waiting',
      gridSize: 4,
      imageKey: '',
      pieces: [],
      startTime: null,
      endTime: null,
      players: [],
      winner: '',
      totalMoves: 0,
    });

    const { ready, newGame } = useGame({
      socket: props.socket as any,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => gameState.value?.status === 'finished',
      lobbyRoute: '/jigsaw/lobby',
    });

    const { fire: fireConfetti } = useConfetti();

    watch(() => gameState.value?.status, (newVal) => {
      if (newVal === 'finished') setTimeout(fireConfetti, 300);
    });

    const boardWrapper = ref<HTMLElement | null>(null);
    const boardPx = ref(420);
    const trayPiecePx = ref(68);

    function updateSizes() {
      if (!boardWrapper.value) return;
      const rect = boardWrapper.value.getBoundingClientRect();
      const avail = Math.min(rect.width - 12, rect.height - 12, 540);
      boardPx.value = Math.max(160, Math.floor(avail));
      trayPiecePx.value = Math.min(72, Math.max(48, Math.floor(boardPx.value / 5.5)));
    }

    let ro: ResizeObserver | null = null;
    onMounted(() => {
      updateSizes();
      ro = new ResizeObserver(updateSizes);
      if (boardWrapper.value) ro.observe(boardWrapper.value);
    });
    onUnmounted(() => ro?.disconnect());

    return { gameState, ready, newGame, boardWrapper, boardPx, trayPiecePx };
  },

  data() {
    return {
      imageLoaded: false,
      selectedPieceId: null as number | null,
      draggingPieceId: null as number | null,
      pendingPickupId: null as number | null,
      dragPiece: null as JigsawPiece | null,
      dragX: 0,
      dragY: 0,
      dragIsTouch: false,
      snapHint: null as { row: number; col: number; occupied: boolean } | null,
      suppressNextTap: false,
      activePointerCleanup: null as (() => void) | null,
      isHowToPlayOpen: false,
      currentTime: Date.now(),
      timerInterval: null as ReturnType<typeof setInterval> | null,
    };
  },

  computed: {
    mySocketId(): string {
      return (this.socket as any)?.id ?? '';
    },
    cellPx(): number {
      return this.boardPx / (this.gameState?.gridSize ?? 4);
    },
    boardContainerStyle(): object {
      return { width: this.boardPx + 'px', height: this.boardPx + 'px' };
    },
    imageUrl(): string {
      if (!this.gameState?.imageKey) return '';
      return new URL(`../../assets/images/jigsaw/${this.gameState.imageKey}.jpg`, import.meta.url).href;
    },
    gridCells(): Array<{ row: number; col: number }> {
      const gs = this.gameState?.gridSize ?? 4;
      const cells: Array<{ row: number; col: number }> = [];
      for (let row = 0; row < gs; row++) {
        for (let col = 0; col < gs; col++) {
          cells.push({ row, col });
        }
      }
      return cells;
    },
    placedPieces(): JigsawPiece[] {
      return this.gameState?.pieces?.filter((p) => p.placed) ?? [];
    },
    boardPieces(): JigsawPiece[] {
      return this.gameState?.pieces?.filter((p) => p.boardRow !== null && p.boardCol !== null) ?? [];
    },
    movableBoardCount(): number {
      return this.boardPieces.filter((p) => !p.placed).length;
    },
    unplacedPieces(): JigsawPiece[] {
      return this.gameState?.pieces?.filter((p) => p.boardRow === null && p.boardCol === null) ?? [];
    },
    sortedTrayPieces(): JigsawPiece[] {
      return [...this.unplacedPieces].sort((a, b) => a.trayIndex - b.trayIndex);
    },
    placedCount(): number {
      return this.placedPieces.length;
    },
    totalCount(): number {
      return this.gameState?.pieces?.length ?? 16;
    },
    progressPct(): number {
      return this.totalCount ? (this.placedCount / this.totalCount) * 100 : 0;
    },
    isSelectedOwned(): boolean {
      return this.selectedPieceId !== null && this.isOwnedByMe(this.selectedPieceId);
    },
    elapsedDisplay(): string {
      if (!this.gameState?.startTime || !this.gameState?.endTime) return '0s';
      return formatDuration(this.gameState.endTime - this.gameState.startTime);
    },
    dynamicTimeDisplay(): string {
      if (this.gameState?.status === 'finished' && this.gameState?.endTime && this.gameState?.startTime) {
        return formatDuration(this.gameState.endTime - this.gameState.startTime);
      }
      if (!this.gameState?.startTime) return '0s';
      return formatDuration(this.currentTime - this.gameState.startTime);
    },
    dragGhostStyle(): object {
      if (!this.dragPiece) return {};
      const yOffset = this.dragIsTouch ? TOUCH_Y_OFFSET : 0;
      const size = this.snapHint ? this.cellPx : this.trayPiecePx * 1.1;
      const gs = this.gameState?.gridSize ?? 4;
      return {
        left: (this.dragX - size / 2) + 'px',
        top: (this.dragY - yOffset - size / 2) + 'px',
        width: size + 'px',
        height: size + 'px',
        backgroundImage: this.imageLoaded ? `url(${this.imageUrl})` : 'none',
        backgroundSize: `${size * gs}px ${size * gs}px`,
        backgroundPosition: `-${this.dragPiece.col * size}px -${this.dragPiece.row * size}px`,
      };
    },
  },

  watch: {
    imageUrl: {
      immediate: true,
      handler(url: string) {
        if (!url) return;
        this.imageLoaded = false;
        const img = new Image();
        img.onload = () => {
          this.imageLoaded = true;
        };
        img.src = url;
      },
    },
    'gameState.status': {
      immediate: true,
      handler(status: string) {
        if (status === 'finished') {
          this.resetLocalInteraction();
          this.stopTimer();
        }
      },
    },
    'gameState.startTime': {
      immediate: true,
      handler(startTime: number | null) {
        if (startTime && this.gameState?.status !== 'finished') {
          this.startTimer();
        } else {
          this.stopTimer();
        }
      },
    },
    'gameState.pieces': {
      deep: true,
      handler(pieces: JigsawPiece[]) {
        if (!pieces) return;
        this.reconcileServerOwnership(pieces);
      },
    },
  },

  mounted() {
    if (this.gameState?.startTime && this.gameState?.status !== 'finished') {
      this.startTimer();
    }
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('blur', this.onWindowBlur);
  },

  beforeUnmount() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('blur', this.onWindowBlur);
    this.stopTimer();
    if (this.activePointerCleanup) {
      this.activePointerCleanup();
      this.activePointerCleanup = null;
    }
    const heldId = this.draggingPieceId ?? this.selectedPieceId;
    if (heldId !== null) {
      this.socket.emit('make-move', { roomKey: this.roomKey, action: 'cancel', pieceId: heldId });
      this.selectedPieceId = null;
      this.draggingPieceId = null;
      this.pendingPickupId = null;
      this.dragPiece = null;
    }
  },

  methods: {
    startTimer() {
      if (this.timerInterval) return;
      this.currentTime = Date.now();
      this.timerInterval = setInterval(() => {
        this.currentTime = Date.now();
      }, 500);
    },
    stopTimer() {
      if (this.timerInterval) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
      }
    },
    onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && this.selectedPieceId !== null) {
        this.clearSelectedPiece();
      }
    },
    onWindowBlur() {
      if (this.activePointerCleanup) {
        this.activePointerCleanup();
        this.activePointerCleanup = null;
      }
    },
    onTrayWheel(event: WheelEvent) {
      const el = this.$refs.trayList as HTMLElement | null;
      if (!el) return;
      const isHorizontal = el.scrollWidth > el.clientWidth + 2;
      if (isHorizontal && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        el.scrollLeft += event.deltaY;
        event.preventDefault();
      }
    },
    getPlayerDotClass(playerNum: number): string {
      const colors = [
        'bg-neo-secondary',
        'bg-neo-accent',
        'bg-emerald-500',
        'bg-sky-500',
        'bg-violet-500',
        'bg-pink-500',
        'bg-amber-500',
        'bg-teal-500',
      ];
      return colors[(playerNum - 1) % colors.length];
    },
    isPlayerHoldingPiece(socketId: string): boolean {
      return Boolean(this.gameState?.pieces?.some((p) => p.lockedBy === socketId && !p.placed));
    },
    isLockedByOther(piece: JigsawPiece): boolean {
      return Boolean(piece.lockedBy && piece.lockedBy !== this.mySocketId);
    },
    isOwnedByMe(pieceId: number): boolean {
      const piece = this.gameState?.pieces?.find((p) => p.id === pieceId);
      return Boolean(piece && piece.lockedBy === this.mySocketId && !piece.placed);
    },
    getLockHolder(piece: JigsawPiece): { playerNum: number; label: string; fullName: string; dotClass: string } | null {
      if (!piece.lockedBy) return null;
      const holder = this.gameState?.players?.find((p) => p.id === piece.lockedBy);
      const playerNum = holder?.player ?? 1;
      const fullName = holder?.name || `Player ${playerNum}`;
      return {
        playerNum,
        label: `P${playerNum}`,
        fullName,
        dotClass: this.getPlayerDotClass(playerNum),
      };
    },
    trayPieceAriaLabel(piece: JigsawPiece): string {
      const holder = this.getLockHolder(piece);
      if (holder && piece.lockedBy !== this.mySocketId) {
        return `Tray piece held by ${holder.fullName} (${holder.label})`;
      }
      if (this.selectedPieceId === piece.id) {
        return this.isSelectedOwned
          ? 'Selected puzzle piece. Choose a board cell to place or activate again to cancel.'
          : 'Claiming puzzle piece…';
      }
      return 'Tray puzzle piece. Activate or drag to place on the board.';
    },
    boardPieceAriaLabel(piece: JigsawPiece): string {
      if (piece.placed) {
        return `Solved piece locked at row ${piece.row + 1}, column ${piece.col + 1}`;
      }
      const holder = this.getLockHolder(piece);
      if (holder && piece.lockedBy !== this.mySocketId) {
        return `Movable piece held by ${holder.fullName} (${holder.label})`;
      }
      return `Movable piece at row ${(piece.boardRow ?? 0) + 1}, column ${(piece.boardCol ?? 0) + 1}. Activate or drag to move.`;
    },
    isCellOccupied(row: number, col: number, ignorePieceId?: number | null): boolean {
      return Boolean(
        this.gameState?.pieces?.some(
          (p) => p.boardRow === row && p.boardCol === col && p.id !== ignorePieceId
        )
      );
    },
    boardPieceStyle(piece: JigsawPiece): object {
      return {
        left: (piece.boardCol! * this.cellPx) + 'px',
        top: (piece.boardRow! * this.cellPx) + 'px',
        width: this.cellPx + 'px',
        height: this.cellPx + 'px',
        backgroundImage: this.imageLoaded ? `url(${this.imageUrl})` : 'none',
        backgroundSize: `${this.boardPx}px ${this.boardPx}px`,
        backgroundPosition: `-${piece.col * this.cellPx}px -${piece.row * this.cellPx}px`,
      };
    },
    trayPieceStyle(piece: JigsawPiece): object {
      const gs = this.gameState?.gridSize ?? 4;
      return {
        width: this.trayPiecePx + 'px',
        height: this.trayPiecePx + 'px',
        backgroundImage: this.imageLoaded ? `url(${this.imageUrl})` : 'none',
        backgroundSize: `${this.trayPiecePx * gs}px ${this.trayPiecePx * gs}px`,
        backgroundPosition: `-${piece.col * this.trayPiecePx}px -${piece.row * this.trayPiecePx}px`,
      };
    },
    getBoardCell(clientX: number, clientY: number, pieceId?: number | null): { row: number; col: number; occupied: boolean } | null {
      const boardContainer = this.$refs.boardContainer as HTMLElement | null;
      if (!boardContainer) return null;
      const containerRect = boardContainer.getBoundingClientRect();

      const x = clientX - containerRect.left;
      const y = clientY - containerRect.top;
      const gs = this.gameState?.gridSize ?? 4;
      const tolerance = this.cellPx * 0.25;

      if (x < -tolerance || y < -tolerance || x > this.boardPx + tolerance || y > this.boardPx + tolerance) {
        return null;
      }

      const clampedCol = Math.max(0, Math.min(gs - 1, Math.floor(x / this.cellPx)));
      const clampedRow = Math.max(0, Math.min(gs - 1, Math.floor(y / this.cellPx)));
      const occupied = this.isCellOccupied(clampedRow, clampedCol, pieceId);
      return { row: clampedRow, col: clampedCol, occupied };
    },
    resetLocalInteraction() {
      if (this.activePointerCleanup) {
        this.activePointerCleanup();
        this.activePointerCleanup = null;
      }
      this.selectedPieceId = null;
      this.draggingPieceId = null;
      this.pendingPickupId = null;
      this.dragPiece = null;
      this.snapHint = null;
    },
    reconcileServerOwnership(pieces: JigsawPiece[]) {
      const byId = new Map(pieces.map((p) => [p.id, p]));

      if (this.selectedPieceId !== null) {
        const piece = byId.get(this.selectedPieceId);
        if (!piece || piece.placed || (piece.lockedBy && piece.lockedBy !== this.mySocketId)) {
          this.selectedPieceId = null;
          if (this.pendingPickupId === piece?.id || !piece) this.pendingPickupId = null;
        } else if (piece.lockedBy === this.mySocketId && this.pendingPickupId === piece.id) {
          this.pendingPickupId = null;
        } else if (!piece.lockedBy && this.pendingPickupId !== piece.id) {
          this.selectedPieceId = null;
        }
      }

      if (this.draggingPieceId !== null) {
        const piece = byId.get(this.draggingPieceId);
        if (!piece || piece.placed || (piece.lockedBy && piece.lockedBy !== this.mySocketId)) {
          if (this.activePointerCleanup) {
            this.activePointerCleanup();
            this.activePointerCleanup = null;
          }
          this.draggingPieceId = null;
          this.dragPiece = null;
          this.snapHint = null;
          if (this.pendingPickupId === piece?.id || !piece) this.pendingPickupId = null;
        } else if (piece.lockedBy === this.mySocketId && this.pendingPickupId === piece.id) {
          this.pendingPickupId = null;
        }
      }

      // Release any orphaned server lock if local drag/selection already ended before server confirmation arrived
      for (const p of pieces) {
        if (
          p.lockedBy === this.mySocketId
          && !p.placed
          && p.id !== this.selectedPieceId
          && p.id !== this.draggingPieceId
          && p.id !== this.pendingPickupId
        ) {
          this.socket.emit('make-move', { roomKey: this.roomKey, action: 'cancel', pieceId: p.id });
        }
      }
    },

    // ---- Shared Pickup / Cancel / Drop Actions ----
    requestPickup(pieceId: number) {
      if (this.isOwnedByMe(pieceId)) {
        this.pendingPickupId = null;
        return;
      }
      if (this.selectedPieceId !== null && this.selectedPieceId !== pieceId) {
        this.socket.emit('make-move', { roomKey: this.roomKey, action: 'cancel', pieceId: this.selectedPieceId });
      }
      this.pendingPickupId = pieceId;
      this.socket.emit('make-move', { roomKey: this.roomKey, action: 'pickup', pieceId });
    },

    requestCancel(pieceId: number) {
      if (this.selectedPieceId === pieceId) this.selectedPieceId = null;
      if (this.draggingPieceId === pieceId) {
        this.draggingPieceId = null;
        this.dragPiece = null;
        this.snapHint = null;
      }
      if (this.pendingPickupId === pieceId) this.pendingPickupId = null;
      this.socket.emit('make-move', { roomKey: this.roomKey, action: 'cancel', pieceId });
    },

    requestDrop(pieceId: number, row: number | null, col: number | null) {
      // Wait for server ownership before accepting a drop
      if (!this.isOwnedByMe(pieceId)) {
        // Clear any finished drag state; if server grants lock later, reconcileServerOwnership cancels it
        if (this.draggingPieceId === pieceId) {
          this.draggingPieceId = null;
          this.dragPiece = null;
          this.snapHint = null;
          if (this.pendingPickupId === pieceId) this.pendingPickupId = null;
        }
        return;
      }

      this.draggingPieceId = null;
      this.selectedPieceId = null;
      this.pendingPickupId = null;
      this.dragPiece = null;
      this.snapHint = null;

      if (row !== null && col !== null) {
        // Server handles both valid placement and occupied-cell return-to-tray
        this.socket.emit('make-move', {
          roomKey: this.roomKey,
          action: 'drop',
          pieceId,
          row,
          col,
        });
      } else {
        this.socket.emit('make-move', {
          roomKey: this.roomKey,
          action: 'cancel',
          pieceId,
        });
      }
    },

    // ---- Tap-to-Select / Tap-to-Place & Keyboard ----
    clearSelectedPiece() {
      if (this.selectedPieceId !== null) {
        this.requestCancel(this.selectedPieceId);
      }
    },

    onPieceTap(piece: JigsawPiece) {
      if (this.suppressNextTap) {
        this.suppressNextTap = false;
        return;
      }
      if (this.gameState.status === 'finished' || piece.placed || this.isLockedByOther(piece)) return;

      if (this.selectedPieceId === piece.id) {
        this.clearSelectedPiece();
        return;
      }
      this.selectedPieceId = piece.id;
      this.requestPickup(piece.id);
    },

    onBoardCellActivate(row: number, col: number) {
      if (this.selectedPieceId === null || !this.isSelectedOwned) return;
      this.requestDrop(this.selectedPieceId, row, col);
    },

    // ---- Unified Pointer Drag (Mouse, Pen, Touch) ----
    onPiecePointerDown(event: PointerEvent, piece: JigsawPiece, fromTray: boolean) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (this.gameState.status === 'finished' || piece.placed || this.isLockedByOther(piece)) return;

      if (this.activePointerCleanup) {
        this.activePointerCleanup();
        this.activePointerCleanup = null;
      }

      const pointerId = event.pointerId;
      const isTouch = event.pointerType === 'touch';
      const startX = event.clientX;
      const startY = event.clientY;
      const isVerticalTray = window.matchMedia('(orientation: landscape) and (max-height: 540px)').matches;
      let dragStarted = false;
      let abortedForScroll = false;

      const blockTouchScroll = (te: TouchEvent) => {
        if (dragStarted && te.cancelable) te.preventDefault();
      };

      const startDrag = (clientX: number, clientY: number) => {
        dragStarted = true;
        this.suppressNextTap = true;
        if (this.selectedPieceId !== null && this.selectedPieceId !== piece.id) {
          this.socket.emit('make-move', { roomKey: this.roomKey, action: 'cancel', pieceId: this.selectedPieceId });
        }
        this.selectedPieceId = null;
        this.draggingPieceId = piece.id;
        this.dragPiece = piece;
        this.dragX = clientX;
        this.dragY = clientY;
        this.dragIsTouch = isTouch;
        this.requestPickup(piece.id);
        this.snapHint = this.getBoardCell(clientX, clientY - (isTouch ? TOUCH_Y_OFFSET : 0), piece.id);
      };

      const removeListeners = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onCancel);
        if (isTouch) {
          document.removeEventListener('touchmove', blockTouchScroll);
        }
        this.activePointerCleanup = null;
      };

      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId || abortedForScroll) return;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;

        if (!dragStarted) {
          if (isTouch && fromTray) {
            if (isVerticalTray) {
              if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
                abortedForScroll = true;
                removeListeners();
                return;
              }
              if (Math.abs(dx) > 10 && Math.abs(dx) >= Math.abs(dy)) {
                startDrag(ev.clientX, ev.clientY);
              } else {
                return;
              }
            } else {
              if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
                abortedForScroll = true;
                removeListeners();
                return;
              }
              if (dy < -10 || (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx))) {
                startDrag(ev.clientX, ev.clientY);
              } else {
                return;
              }
            }
          } else {
            if (Math.hypot(dx, dy) > 6) {
              startDrag(ev.clientX, ev.clientY);
            } else {
              return;
            }
          }
        }

        this.dragX = ev.clientX;
        this.dragY = ev.clientY;
        this.snapHint = this.getBoardCell(ev.clientX, ev.clientY - (isTouch ? TOUCH_Y_OFFSET : 0), piece.id);
      };

      const onCancel = (ev?: PointerEvent) => {
        if (ev && ev.pointerId !== pointerId) return;
        removeListeners();
        if (dragStarted) {
          setTimeout(() => { this.suppressNextTap = false; }, 50);
          this.requestCancel(piece.id);
        }
      };

      const onUp = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        removeListeners();
        if (!dragStarted) return;
        setTimeout(() => { this.suppressNextTap = false; }, 50);
        const cell = this.getBoardCell(ev.clientX, ev.clientY - (isTouch ? TOUCH_Y_OFFSET : 0), piece.id);
        this.requestDrop(piece.id, cell ? cell.row : null, cell ? cell.col : null);
      };

      this.activePointerCleanup = () => onCancel();
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onCancel);
      if (isTouch) {
        document.addEventListener('touchmove', blockTouchScroll, { passive: false });
      }
    },
  },
});
</script>

<style scoped>
@media (orientation: landscape) and (max-height: 540px) {
  .jigsaw-header {
    padding-block: 0.25rem;
  }

  .jigsaw-team {
    display: none;
  }

  .jigsaw-main {
    flex-direction: row;
    align-items: stretch;
  }

  .jigsaw-tray {
    width: 11rem;
    max-width: 11rem;
    height: 100%;
    margin: 0;
  }

  .jigsaw-tray-list {
    flex-direction: column;
    overflow-x: hidden;
    overflow-y: auto;
    padding-right: 0.25rem;
    min-height: 0 !important;
    flex: 1 1 auto;
  }

  .jigsaw-tray-list > button {
    touch-action: pan-y;
  }
}
</style>
