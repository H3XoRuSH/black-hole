<template>
  <div v-if="isValidGame"
    class="bingo-page flex-grow flex flex-col items-center h-full p-2 sm:p-4 md:p-6 pb-safe select-none overflow-hidden"
  >
    <div class="w-full max-w-lg flex flex-wrap items-center justify-between gap-x-2 gap-y-1 mb-1.5 sm:mb-2 flex-shrink-0">
      <div class="flex items-center gap-1 sm:gap-2">
        <span class="text-xs text-neo-text/70 font-mono font-bold">Drawn {{ gameState.drawnNumbers.length }}/75</span>
        <span class="text-[11px] font-black uppercase px-1.5 py-0.5 border border-black bg-neo-secondary/30 text-neo-text">
          {{ gameState.players.length }}P
        </span>
        <button
          type="button"
          v-if="muted || speechUnlocked"
          @click="toggleMute"
          class="p-2 sm:p-1.5 min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-lg hover:bg-neo-muted/20 transition-colors cursor-pointer active:scale-95 touch-manipulation"
          :title="muted ? 'Unmute announcements' : 'Mute announcements'"
          :aria-label="muted ? 'Unmute announcements' : 'Mute announcements'"
        >
          <svg v-if="muted" xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-neo-text/70" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
          </svg>
        </button>
        <button
          v-else
          type="button"
          @click="unlockSpeech"
          class="text-[11px] font-black uppercase px-2 min-h-11 border border-black bg-neo-secondary text-black cursor-pointer touch-manipulation"
        >
          Enable voice
        </button>
      </div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="openHowToPlay"
          class="text-gray-400 dark:text-gray-500 hover:text-blue-500 dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-900/30 p-2 sm:p-1.5 min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 rounded-lg flex items-center justify-center cursor-pointer active:scale-95 flex-shrink-0 border border-transparent hover:border-blue-200/50 dark:hover:border-blue-700/50 transition-all duration-200 touch-manipulation"
          title="How to Play"
          aria-label="How to Play"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
        <router-link to="/menu"
          class="text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all p-2 sm:p-1.5 min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 flex items-center justify-center rounded-lg cursor-pointer active:scale-95 flex-shrink-0 touch-manipulation"
          title="Leave Game"
          aria-label="Leave Game"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
        </router-link>
      </div>
    </div>

    <div class="w-full max-w-[400px] flex flex-col min-h-0 items-center gap-2">
      <div class="w-full flex gap-1 items-center font-black text-xs sm:text-sm tabular-nums">
        <div class="flex-1 grid grid-cols-5 gap-1 items-center" aria-label="Latest calls, newest first">
          <template v-if="recent.length">
            <span v-for="(n, i) in recent" :key="n"
              class="text-center whitespace-nowrap"
              :class="i === 0 ? 'bg-neo-secondary text-black neo-border-2 py-2 text-base sm:text-xl' : 'text-neo-text/80'"
            >{{ callLabel(n) }}</span>
          </template>
          <span v-else class="col-span-5">First call in a few seconds…</span>
        </div>
        <button class="min-h-11 px-2 underline cursor-pointer" @click="historyDialog?.showModal()">History</button>
      </div>
      <span class="sr-only" aria-live="polite" aria-atomic="true">{{ announcement }}</span>
      <div v-if="gameOver" role="status" class="font-black text-center break-all">{{ gameState.winner }}</div>
      <div v-else class="text-xs font-bold text-center">
        {{ gameState.drawnNumbers.length === 75 ? 'All called! You can still mark and claim.' : 'Tap dashed numbers to mark them.' }}
      </div>

      <div class="w-full overflow-y-auto p-1">
        <div class="bingo-card-wrap mx-auto bg-neo-card-bg neo-border neo-shadow-sm p-2 grid grid-cols-5 gap-1">
          <span v-for="letter in 'BINGO'" :key="letter" class="text-center text-sm font-black">{{ letter }}</span>
          <button
            v-for="cell in cells"
            :key="cell.key"
            type="button"
            class="relative aspect-square flex items-center justify-center border-2 text-lg sm:text-xl font-black touch-manipulation"
            :class="cell.winning ? 'bg-neo-secondary text-black border-black outline-2 outline-black'
              : cell.marked ? 'bg-emerald-700 text-white border-black'
                : cell.called ? 'bg-amber-200 text-black border-dashed border-black enabled:cursor-pointer'
                  : 'border-neo-text/25'"
            :aria-label="cell.label"
            :disabled="gameOver || !cell.called || cell.marked"
            @click="daubCell(cell.row, cell.col)"
          >
            <span v-if="cell.number">{{ cell.number }}</span>
            <span v-else class="text-[10px] sm:text-xs">FREE</span>
            <span v-if="cell.marked" aria-hidden="true" class="absolute top-0 right-0.5 text-xs leading-none">{{ cell.winning ? '★' : '✓' }}</span>
          </button>
        </div>
      </div>

      <dialog ref="historyDialog" class="m-auto w-[90vw] max-w-sm bg-neo-card-bg text-neo-text neo-border p-4 backdrop:bg-black/60" aria-label="Call history">
        <div class="flex justify-between items-center font-black">
          Latest first · {{ gameState.drawnNumbers.length }}/75
          <button class="min-h-11 px-2 underline cursor-pointer" @click="historyDialog?.close()">Close</button>
        </div>
        <div class="grid grid-cols-5 gap-1 max-h-[60dvh] overflow-y-auto text-center font-bold text-sm">
          <span v-for="n in [...gameState.drawnNumbers].reverse()" :key="n" class="py-1 bg-neo-bg">{{ callLabel(n) }}</span>
          <span v-if="!recent.length" class="col-span-5">No calls yet</span>
        </div>
      </dialog>
    </div>

    <div class="flex-shrink-0 w-full max-w-lg flex justify-center pt-2 pb-4">
      <button
        v-if="!gameOver"
        @click="callBingo"
        :disabled="!canClaim"
        :class="canClaim ? 'bg-neo-secondary text-black ring-4 ring-emerald-600' : 'bg-neo-card-bg text-neo-text/70'"
        class="font-black px-5 py-2.5 min-h-11 rounded-none neo-btn uppercase tracking-wider text-sm touch-manipulation"
      >
        {{ canClaim ? 'Call BINGO!' : 'BINGO!' }}
      </button>
      <button
        v-else
        @click="newGame"
        :disabled="ready"
        class="bg-neo-accent text-white font-black py-2.5 px-6 min-h-11 rounded-none transition-all duration-100 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 cursor-pointer neo-btn uppercase tracking-wider touch-manipulation"
      >
        <span v-if="ready" class="flex items-center gap-1.5 justify-center">Waiting<WaitingIndicator /></span>
        <span v-else>Play Again</span>
      </button>
    </div>
  </div>
  <div v-else class="h-full flex flex-col items-center justify-center p-6">
    <p class="text-lg text-gray-500 font-medium">Invalid game state. Redirecting to lobby...</p>
  </div>

  <HowToPlayModal
    :is-open="isHowToPlayOpen"
    game-id="bingo"
    @close="closeHowToPlay"
  />

</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';
import { Socket } from 'socket.io-client';
import { bingoLine } from '../../utils/bingo.js';
import { useGame } from '../../composables/useGame.js';
import { useSpeech } from '../../composables/useSpeech.js';
import { useConfetti } from '../../composables/useConfetti.js';
import type { BingoGameState as GameState } from '../../types/shared.js';
import WaitingIndicator from '../ui/WaitingIndicator.vue';
import HowToPlayModal from '../modals/HowToPlayModal.vue';

export default defineComponent({
  name: 'Bingo',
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
    const gameState = ref<GameState>(
      props.initialGameState || {
        cards: {},
        daubed: {},
        drawnNumbers: [],
        phase: 'playing',
        winner: '',
        players: [],
        currentPlayer: 1,
        totalMoves: 0,
      }
    );

    const historyDialog = ref<HTMLDialogElement>();
    const announcement = ref('');
    const isHowToPlayOpen = ref(false);
    const openHowToPlay = () => {
      isHowToPlayOpen.value = true;
    };
    const closeHowToPlay = () => {
      isHowToPlayOpen.value = false;
    };

    const confetti = useConfetti();
    const { muted, unlocked: speechUnlocked, speak, toggleMute, unlockSpeech } = useSpeech();
    const callLabel = (n: number) => `${'BINGO'[Math.floor((n - 1) / 15)]} ${n}`;
    let socketId = props.socket.id;
    watch(() => gameState.value.drawnNumbers, (calls, previous) => {
      if (props.socket.id !== socketId || !calls.length) {
        socketId = props.socket.id;
        announcement.value = '';
        historyDialog.value?.close();
      } else if (calls.length === previous.length + 1) {
        announcement.value = callLabel(calls[calls.length - 1]);
        speak(announcement.value);
      }
    });

    watch(
      () => gameState.value?.winner,
      (winner) => {
        if (winner && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          confetti.fire();
        }
      }
    );

    const game = useGame({
      socket: props.socket as any,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => !!gameState.value?.winner,
      lobbyRoute: '/bingo/lobby',
      onGameState: (state: GameState, { setReady }) => {
        gameState.value = state;
        setReady(!!state.players.find((p) => p.player === props.player)?.ready);
      },
    });

    return {
      ...game,
      gameState,
      historyDialog,
      announcement,
      callLabel,
      isHowToPlayOpen,
      openHowToPlay,
      closeHowToPlay,
      muted,
      speechUnlocked,
      confetti,
      toggleMute,
      unlockSpeech,
    };
  },
  computed: {
    isValidGame() {
      return this.roomKey && this.player && this.gameState.players && this.gameState.players.length >= 1;
    },
    gameOver() {
      return !!this.gameState.winner;
    },
    recent() {
      return this.gameState.drawnNumbers.slice(-5).reverse();
    },
    canClaim() {
      return !this.gameOver && !!bingoLine(this.gameState.daubed[this.player] || []);
    },
    cells() {
      const state = this.gameState;
      const marks = state.daubed[this.player] || [];
      return (state.cards[this.player] || []).flatMap((numbers, row) => numbers.map((number, col) => {
        const key = `${row},${col}`;
        const marked = marks.includes(key);
        const called = state.drawnNumbers.includes(number);
        const winning = state.winningPlayer === this.player && state.winningLine?.includes(key);
        const status = winning ? 'winning line' : marked ? 'marked' : called ? 'called' : 'uncalled';
        const label = `${number ? this.callLabel(number) : 'Free'}, ${status}`;
        return { key, row, col, number, marked, called, winning, label };
      }));
    },
  },
  methods: {
    daubCell(row: number, col: number) {
      if (!this.speechUnlocked && !this.muted) this.unlockSpeech();
      this.socket.emit('make-move', { roomKey: this.roomKey, action: 'daub', row, col });
    },
    callBingo() {
      if (this.canClaim) this.socket.emit('make-move', { roomKey: this.roomKey, action: 'call-bingo' });
    },
  },
});
</script>

<style scoped>
.bingo-card-wrap {
  max-width: clamp(256px, calc(100dvh - 280px), 388px);
}

button:focus-visible {
  outline: 3px solid var(--color-neo-text);
  outline-offset: 1px;
}
</style>
