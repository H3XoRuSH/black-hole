<template>
  <div v-if="isValidGame"
    :style="viewportStyle"
    class="chain fixed inset-x-0 top-0 flex flex-col items-center h-dvh p-2 sm:p-4 md:p-6 select-none overflow-hidden"
  >
    <!-- Top Bar -->
    <div class="w-full max-w-lg flex items-center justify-between mb-2 flex-shrink-0">
      <div class="text-xs text-neo-text font-mono">
        <template v-if="!gameOver">
          Score {{ gameState.score }}
          <span class="ml-2 hidden sm:inline">Link {{ gameState.score + 1 }}</span>
          <span class="ml-2 text-rose-700 dark:text-rose-300">Mistakes: {{ gameState.mistakes || 0 }}</span>
        </template>
      </div>
      <div class="flex items-center gap-2">
        <button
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

    <main v-if="!gameOver" class="w-full max-w-lg overflow-y-auto min-h-0 px-2 pb-4 text-neo-text sm:my-auto">
      <section v-if="gameState.phase === 'playing'" class="puzzle bg-white dark:bg-neo-card-bg neo-border neo-shadow-sm p-4 sm:p-6 text-center">
        <h1 class="text-xs uppercase tracking-widest font-black">Complete the phrase</h1>
        <div class="phrase my-4 flex flex-wrap justify-center items-center gap-2 font-black uppercase text-2xl sm:text-3xl" aria-live="polite">
          <span class="break-all">{{ gameState.currentWord }}</span>
          <span aria-hidden="true">&rarr;</span>
          <span :aria-label="gameState.answerDisplay.split('').join(' ').replaceAll('_', 'blank')" role="img" class="inline-flex flex-wrap gap-1 justify-center">
            <span
              v-for="(ch, idx) in gameState.answerDisplay"
              :key="idx"
              class="font-mono border-b-2 w-[1em]"
              :class="idx && idx === gameState.revealIndex ? 'bg-neo-secondary text-black border-black' : 'border-neo-text/50'"
            >{{ ch === '_' ? '&nbsp;' : ch }}</span>
          </span>
        </div>
        <form @submit.prevent="submitGuess" class="flex items-center gap-2">
          <input
            ref="guessInputRef"
            v-model="playerGuess"
            aria-label="Missing word"
            aria-describedby="guess-feedback"
            :aria-invalid="!!validationError"
            placeholder="Missing word"
            enterkeyhint="go"
            autocomplete="off"
            autocorrect="off"
            autocapitalize="off"
            spellcheck="false"
            class="min-w-0 flex-1 px-3 py-3 text-base neo-input"
            :readonly="submitting"
            data-guess-input
            @input="validationError = ''"
          />
          <button type="submit" :disabled="submitting || !playerGuess.trim()"
            class="bg-neo-accent text-black font-black px-4 min-h-12 disabled:opacity-50 cursor-pointer neo-btn uppercase text-sm"
          >Guess</button>
        </form>
        <p id="guess-feedback" role="status" class="mt-3 text-sm font-bold">
          <span v-if="validationError" class="text-rose-700 dark:text-rose-300">{{ validationError }}</span>
          <template v-else-if="submitting">Checking your guess...</template>
          <template v-else-if="!gameState.answerDisplay.includes('_')">Type {{ gameState.answerDisplay.toUpperCase() }} to solve this link.</template>
          <template v-else-if="gameState.revealIndex">Try again. New letter &mdash; {{ gameState.answerDisplay[gameState.revealIndex].toUpperCase() }}</template>
          <template v-else>One hidden word &middot; {{ gameState.answerDisplay.length }} letters</template>
        </p>
      </section>
      <div v-else class="text-center font-bold p-4 bg-white dark:bg-neo-card-bg neo-border neo-shadow-sm" role="status">
        <p v-if="gameState.phase === 'loading' || submitting">Loading your next clue...</p>
        <template v-else>
          <p>Couldn&rsquo;t load the next clue. Your score is safe.</p>
          <button class="neo-btn bg-neo-accent text-black px-5 mt-3 min-h-11 cursor-pointer" @click="sendMove('retry')">Retry</button>
        </template>
      </div>
      <section v-if="gameState.solvedPairs.length" class="mt-5">
        <h2 class="text-xs uppercase tracking-widest font-black mb-2">Recent links</h2>
        <ol class="divide-y divide-neo-text/20">
          <li v-for="([first, second], i) in gameState.solvedPairs.slice(-3)" :key="i"
            class="flex gap-3 py-1.5 font-bold items-baseline uppercase text-sm break-all">
            <span class="font-mono opacity-70">#{{ Math.max(1, gameState.score - 2) + i }}</span>
            <span>{{ first }} &rarr; {{ second }}</span>
          </li>
        </ol>
      </section>
      <button v-if="gameState.phase !== 'loading'" :disabled="submitting"
        @click="requestFinishGame"
        class="w-full mt-5 min-h-11 text-xs font-black cursor-pointer neo-btn uppercase tracking-wider"
        :class="confirmFinish ? 'text-white bg-rose-700' : 'text-rose-700 dark:text-rose-300 bg-white dark:bg-neo-card-bg'"
      >{{ confirmFinish ? 'Confirm Finish' : 'Finish Game' }}</button>
    </main>

    <HowToPlayModal
      :is-open="isHowToPlayOpen"
      game-id="infinite-word-chain"
      @close="closeHowToPlay"
    />

    <BaseModal
      :is-open="gameOver"
      max-width="max-w-sm"
      :show-close-button="false"
      :close-on-backdrop="false"
      @close="() => {}"
    >
      <div class="flex flex-col items-center">
        <p class="text-lg font-black uppercase tracking-wider text-neo-text mb-4">{{ gameState.winner }}</p>

        <div class="w-full bg-white dark:bg-neo-card-bg text-neo-text neo-border-2 rounded-none p-4 mb-4">
          <p class="text-xs text-neo-text/70 font-black uppercase tracking-wider text-center mb-3">Recap</p>
          <div class="space-y-2 text-sm font-bold uppercase tracking-wide">
            <div class="flex justify-between">
              <span class="text-neo-text/60">Pairs completed</span>
              <span class="font-black">{{ gameState.score || 0 }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-neo-text/60">Mistakes</span>
              <span class="text-neo-text font-black">{{ gameState.mistakes || 0 }}</span>
            </div>
          </div>
        </div>

        <div v-if="gameState.solvedPairs.length > 0" class="w-full bg-white dark:bg-neo-card-bg text-neo-text neo-border-2 rounded-none p-4 mb-4 max-h-40 overflow-y-auto break-all">
          <p class="text-xs text-neo-text/70 font-black uppercase tracking-wider text-center mb-3">Your Chain</p>
          <div class="flex flex-wrap gap-1.5 justify-center">
            <span
              v-for="([first, second], idx) in gameState.solvedPairs"
              :key="idx"
              class="text-xs font-mono px-2 py-0.5 border-2 border-neo-border font-bold"
              :class="idx % 2 === 0 ? 'bg-neo-secondary text-black' : 'bg-neo-accent text-black'"
            >
              {{ first }} &rarr; {{ second }}
            </span>
          </div>
        </div>

        <div class="flex flex-col w-full space-y-2">
          <button
            @click="handlePlayAgain"
            :disabled="waiting"
            class="w-full bg-neo-accent text-black font-black py-2.5 px-8 rounded-none transition-all duration-100 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 cursor-pointer neo-btn uppercase tracking-wider"
          >
            <span v-if="waiting" class="flex items-center gap-1.5 justify-center">Waiting<WaitingIndicator /></span>
            <span v-else>Play Again</span>
          </button>
          <router-link to="/menu"
            class="w-full block text-center bg-white dark:bg-neo-card-bg text-neo-text font-black py-2.5 px-8 rounded-none transition-all duration-100 cursor-pointer neo-btn uppercase tracking-wider"
          >
            Main Menu
          </router-link>
        </div>
      </div>
    </BaseModal>
  </div>
  <div v-else class="h-full flex flex-col items-center justify-center p-6">
    <p class="text-lg text-gray-500 font-medium">Invalid game state. Redirecting to lobby...</p>
  </div>
</template>

<script lang="ts">
import { useGameViewport } from '../../composables/useGameViewport.js';
import { defineComponent, PropType, ref, computed, watch, onBeforeUnmount } from 'vue';
import { Socket } from 'socket.io-client';
import { useGame } from '../../composables/useGame.js';
import { useConfetti } from '../../composables/useConfetti.js';
import type { InfiniteWordChainGameState as GameState } from '../../types/shared.js';
import WaitingIndicator from '../ui/WaitingIndicator.vue';
import BaseModal from '../ui/BaseModal.vue';
import HowToPlayModal from '../modals/HowToPlayModal.vue';

export default defineComponent({
  name: 'InfiniteWordChain',
  components: { WaitingIndicator, BaseModal, HowToPlayModal },
  emits: ['update-connection-status', 'update-player', 'update-room-key'],
  props: {
    socket: { type: Object as PropType<Socket>, required: true },
    player: { type: Number, required: true },
    roomKey: { type: String, required: true },
    initialGameState: { type: Object as PropType<GameState>, required: true },
    connectionStatus: String,
  },
  setup(props) {
    const gameState = ref<GameState>(props.initialGameState);
    const viewportStyle = useGameViewport();
    const waiting = ref(false);
    const isHowToPlayOpen = ref(false);
    const openHowToPlay = () => {
      isHowToPlayOpen.value = true;
    };
    const closeHowToPlay = () => {
      isHowToPlayOpen.value = false;
    };
    const playerGuess = ref('');
    const submitting = ref(false);
    const validationError = ref('');
    const confirmFinish = ref(false);
    const guessInputRef = ref<HTMLInputElement | null>(null);
    let confirmFinishTimer: ReturnType<typeof setTimeout> | null = null;

    const confetti = useConfetti();

    const gameOver = computed(() => gameState.value.phase === 'game-over');
    watch(gameOver, (over) => {
      if (over && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) confetti.fire();
    });
    watch(guessInputRef, (input) => {
      if (input && document.activeElement === document.body && !window.matchMedia('(pointer: coarse)').matches) {
        input.focus({ preventScroll: true });
      }
    }, { flush: 'post' });

    function sendMove(action: 'retry' | 'finish' | 'submit-guess', guess?: string) {
      if (submitting.value || gameOver.value) return;
      submitting.value = true;
      confirmFinish.value = false;
      props.socket.emit('make-move', { roomKey: props.roomKey, action, guess });
    }

    function submitGuess() {
      const guess = (playerGuess.value || '').trim().toLowerCase();
      if (!guess || gameOver.value || submitting.value || !props.socket) return;
      if (!/^[a-z]+$/.test(guess)) {
        validationError.value = 'Use letters A-Z only. No mistake added.';
        guessInputRef.value?.focus();
        return;
      }

      playerGuess.value = '';
      sendMove('submit-guess', guess);
      guessInputRef.value?.focus({ preventScroll: true });
    }

    function requestFinishGame() {
      if (!props.socket || gameOver.value) return;
      if (!confirmFinish.value) {
        confirmFinish.value = true;
        if (confirmFinishTimer) clearTimeout(confirmFinishTimer);
        confirmFinishTimer = setTimeout(() => {
          confirmFinish.value = false;
        }, 3000);
        return;
      }
      if (confirmFinishTimer) clearTimeout(confirmFinishTimer);
      confirmFinish.value = false;
      sendMove('finish');
    }

    function handlePlayAgain() {
      if (waiting.value || !props.socket) return;
      waiting.value = true;
      props.socket.emit('new-game', { roomKey: props.roomKey });
    }

    const handleInvalidMove = () => {
      submitting.value = false;
    };
    props.socket?.on('invalid-move', handleInvalidMove);

    useGame({
      socket: props.socket as any,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => !!gameState.value?.winner,
      lobbyRoute: '/infinite-word-chain/lobby',
      onGameState: (newState: GameState) => {
        playerGuess.value = '';
        validationError.value = '';
        confirmFinish.value = false;
        gameState.value = newState;
        submitting.value = false;
        if (newState.totalMoves === 0) {
          waiting.value = false;
        }
      },
    });

    onBeforeUnmount(() => {
      if (confirmFinishTimer) clearTimeout(confirmFinishTimer);
      props.socket?.off('invalid-move', handleInvalidMove);
    });

    return {
      gameState,
      waiting,
      isHowToPlayOpen,
      openHowToPlay,
      closeHowToPlay,
      playerGuess,
      submitting,
      validationError,
      confirmFinish,
      guessInputRef,
      viewportStyle,
      gameOver,
      sendMove,
      submitGuess,
      requestFinishGame,
      handlePlayAgain,
    };
  },
  computed: {
    isValidGame() {
      return this.roomKey && this.player && this.gameState.players && this.gameState.players.length >= 1;
    },
  },
});
</script>

<style scoped>
.chain { container-type: size; }
@container (max-height: 460px) {
  .puzzle { padding: 0.5rem; }
  .phrase { margin-block: 0.5rem; font-size: 1.25rem; }
}
@media (prefers-reduced-motion: reduce) {
  .chain * { animation: none !important; transition: none !important; }
}
</style>
