<template>
  <div v-if="isValidGame"
    :style="viewportStyle"
    class="trivia fixed inset-x-0 top-0 flex flex-col items-center h-dvh p-2 sm:p-4 md:p-6 select-none overflow-hidden"
  >
    <!-- Top Bar -->
    <div class="w-full max-w-lg flex items-center justify-between mb-2 flex-shrink-0">
      <div class="text-xs text-neo-text/80 font-mono">
        <template v-if="!gameOver">
          Question {{ Math.min(currentQuestionIndex + 1, totalQuestions) }}/{{ totalQuestions }}
          <span v-if="isSolo" class="ml-2 text-violet-400 font-semibold">(Solo Mode)</span>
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

    <!-- Scoreboard -->
    <div class="scores w-full max-w-lg flex flex-nowrap sm:flex-wrap items-center justify-start sm:justify-center gap-1.5 sm:gap-2 mb-2 sm:mb-3 flex-shrink-0 overflow-x-auto pb-1 sm:pb-0">
      <div
        v-for="p in players"
        :key="p.player"
        class="flex items-center space-x-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-none text-xs transition-all duration-300 border-2 border-black shrink-0"
        :class="getScoreCardClass(p.player)"
      >
        <span class="w-2.5 h-2.5 rounded-full border border-black shrink-0" :class="getDotClass(p.player)"></span>
        <span class="max-w-[6.5rem] truncate">{{ p.name || playerLabel(p.player) }}</span>
        <span class="font-mono ml-1 shrink-0">{{ gameState.scores?.[p.player] || 0 }}</span>
      </div>
    </div>

    <!-- Main Content -->
    <div class="flex-grow min-h-0 flex flex-col items-center justify-start w-full max-w-lg px-2 pt-1 pb-2"
      :class="[gameOver ? 'overflow-y-auto' : 'overflow-hidden', !isSolo && 'chat-space']">
      <!-- Game Over Summary Card -->
      <div v-if="gameOver" class="w-full bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-5 sm:p-6 text-center space-y-6 flex flex-col items-center justify-center rounded-none my-auto animate-slide-up">
        <!-- Animated Trophy Icon -->
        <div class="w-20 h-20 bg-neo-secondary border-4 border-black text-black flex items-center justify-center rounded-none">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="h-10 w-10 text-black">
            <path d="M17 3H21C21.5523 3 22 3.44772 22 4V9C22 10.375 21.0503 11.5283 19.7824 11.8541C19.1417 14.1266 17.2995 15.8924 15 16.6343V19H18V21H6V19H9V16.6343C6.70054 15.8924 4.85834 14.1266 4.21762 11.8541C2.94974 11.5283 2 10.375 2 9V4C2 3.44772 2.44772 3 3 3H7V1H17V3ZM15 3H9V15C9 16.6569 10.3431 18 12 18C13.6569 18 15 16.6569 15 15V3ZM4 5V9C4 9.38793 4.2125 9.7262 4.54291 9.89141L5 10.12V5H4ZM20 5H19V10.12L19.4571 9.89141C19.7875 9.7262 20 9.38793 20 9V5Z"/>
          </svg>
        </div>

        <div>
          <h2 class="text-2xl font-black text-neo-text tracking-wide uppercase">Game Over</h2>
          <p class="text-sm text-neo-text/75 font-bold mt-1">{{ gameState.winner }}</p>
        </div>

        <!-- Leaderboard -->
        <div class="w-full space-y-2.5 max-w-xs">
          <div
            v-for="p in sortedPlayers"
            :key="p.player"
            class="flex items-center justify-between px-4 py-3 rounded-none border-2 border-black font-bold uppercase tracking-wide transition-all duration-100"
            :class="gameState.scores[p.player] === gameState.scores[sortedPlayers[0].player] ? 'bg-neo-secondary text-black neo-shadow-sm' : 'bg-white dark:bg-neo-card-bg text-neo-text opacity-85'"
          >
            <div class="flex items-center space-x-2.5 min-w-0 flex-1">
              <span class="font-mono text-sm font-black w-4 opacity-75 shrink-0">#{{ rank(p.player) }}</span>
              <span class="w-2.5 h-2.5 rounded-full border border-black shrink-0" :class="getDotClass(p.player)"></span>
              <span class="font-bold text-sm truncate">{{ p.name || playerLabel(p.player) }}</span>
            </div>
            <span class="font-mono font-black text-sm shrink-0 whitespace-nowrap">{{ gameState.scores?.[p.player] || 0 }} pts</span>
          </div>
        </div>

        <div class="space-y-2 w-full">
          <p v-if="gameState.triviaOptions.customTopic" class="text-sm font-bold">{{ gameState.triviaOptions.customTopic }}</p>
          <p v-if="gameState.triviaOptions.aiGenerationError" role="alert" class="text-sm font-bold text-red-600 dark:text-red-300">
            {{ gameState.triviaOptions.aiGenerationError }}
          </p>
          <button
            type="button"
            class="neo-btn w-full bg-neo-secondary text-black font-black uppercase py-2.5 px-4 cursor-pointer disabled:cursor-wait"
            :disabled="ready || gameState.triviaOptions.isGeneratingAi"
            @click="newGame"
          >
            <template v-if="gameState.triviaOptions.isGeneratingAi">Generating 10 questions…</template>
            <template v-else-if="ready">Waiting for other players…</template>
            <template v-else>{{ gameState.triviaOptions.customTopic ? 'Next 10 questions' : 'Play again' }}</template>
          </button>
        </div>

        <router-link
          to="/menu"
          class="bg-neo-accent text-black font-black py-2.5 px-8 rounded-none transition-all duration-100 cursor-pointer neo-btn uppercase tracking-wider w-full block text-center"
        >
          Main Menu
        </router-link>
      </div>

      <!-- Loading State -->
      <div v-else-if="!currentQuestion" class="flex flex-col items-center space-y-3 text-gray-400 my-auto">
        <div class="w-8 h-8 border-4 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
        <span class="text-sm animate-pulse">Loading questions...</span>
      </div>

      <!-- Question Card -->
      <div v-else class="question-card w-full min-h-0 flex flex-col bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-3 sm:p-5 my-auto">
        <div :key="currentQuestionIndex" class="prompt min-h-0 overflow-y-auto overscroll-contain [overflow-wrap:anywhere]" tabindex="0" aria-label="Question">
          <!-- Category & Difficulty -->
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span class="text-[10px] font-black uppercase tracking-wider text-neo-text bg-neo-muted/30 border-2 border-black px-2.5 py-1 rounded-none">
              {{ currentQuestion.category }}
            </span>
            <span
              class="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 border-2 border-black rounded-none shrink-0"
              :class="difficultyClass"
            >
              {{ currentQuestion.difficulty }}
            </span>
          </div>

          <!-- Question Text -->
          <p class="text-base sm:text-lg font-black text-neo-text leading-snug pb-2">
            {{ currentQuestion.question }}
          </p>
        </div>

        <!-- Answer Display (Blanks) -->
        <div v-if="phase === 'question-intro' || phase === 'revealing' || phase === 'solved'"
          class="blanks shrink-0 overflow-y-auto text-center border-t-2 border-neo-text/15 py-2"
        >
          <div class="inline-flex flex-wrap items-center justify-center gap-y-1 max-w-full">
            <template v-for="(group, gIdx) in wordGroups" :key="gIdx">
              <span v-if="group.length === 1 && group[0] === ' '" class="inline-block w-3 sm:w-4" />
              <span v-else :class="group.length > 14 ? 'break-all' : 'whitespace-nowrap'">
                <span
                  v-for="(ch, idx) in group"
                  :key="idx"
                  class="font-mono font-black"
                  :class="[displayCharClass(ch, idx), group.length > 12 ? 'text-sm sm:text-lg tracking-wider' : 'text-base sm:text-xl tracking-widest']"
                >{{ ch }}</span>
              </span>
            </template>
          </div>
        </div>

        <div v-if="phase === 'question-intro' || phase === 'revealing'" class="shrink-0">
          <div class="text-center text-xs text-neo-text/75 font-bold mb-2">
            {{ phase === 'question-intro' ? 'Guess now · Hints every 3 seconds' : gameState.revealIndex + ' of ' + gameState.totalLetters + ' revealed' }}
          </div>
          <form @submit.prevent="submitAnswer" class="flex items-center gap-2">
            <input
              v-model="userAnswer"
              aria-label="Your answer"
              type="text"
              placeholder="Type your answer..."
              enterkeyhint="send"
              autocomplete="off"
              autocorrect="off"
              autocapitalize="off"
              spellcheck="false"
              class="flex-grow min-w-0 w-full px-3.5 sm:px-4 py-2.5 text-base placeholder:text-neo-text/50 neo-input"
              :disabled="gameState.solvedBy !== null"
              ref="answerInput"
            />
            <button
              type="submit"
              :disabled="gameState.solvedBy !== null || !userAnswer.trim()"
              class="bg-neo-accent text-black font-black px-3.5 sm:px-5 py-2.5 min-h-11 shrink-0 rounded-none transition-all duration-100 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 cursor-pointer neo-btn uppercase tracking-wider text-sm flex items-center justify-center border-2 border-black touch-manipulation"
            >
              Submit
            </button>
          </form>
        </div>

        <template v-if="phase === 'solved'">
          <div role="status" class="shrink-0 py-2 text-center [overflow-wrap:anywhere]">
            <div v-if="gameState.solvedBy === player" class="text-emerald-600 dark:text-emerald-400 font-bold text-base">
              Correct! +1 point
            </div>
            <div v-else-if="gameState.solvedBy !== null" class="text-amber-600 dark:text-amber-400 font-bold text-base">
              {{ solverName }} answered correctly!
            </div>
            <div v-else class="text-neo-text/70 font-semibold text-base">
              Time’s up! No point this round.
            </div>
          </div>
        </template>
      </div>
    </div>

    <HowToPlayModal
      :is-open="isHowToPlayOpen"
      game-id="trivia"
      @close="closeHowToPlay"
    />
  </div>
  <div v-else class="h-full flex flex-col items-center justify-center p-6">
    <p class="text-lg text-gray-500 font-medium">Invalid game state. Redirecting to lobby...</p>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch, onBeforeUnmount } from 'vue';
import { Socket } from 'socket.io-client';
import { useGame } from '../../composables/useGame.js';
import { useConfetti } from '../../composables/useConfetti.js';
import type { TriviaPublicState as GameState, TriviaSubmission } from '../../types/shared.js';
import HowToPlayModal from '../modals/HowToPlayModal.vue';

export default defineComponent({
  name: 'Trivia',
  components: { HowToPlayModal },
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
    const isHowToPlayOpen = ref(false);
    const openHowToPlay = () => {
      isHowToPlayOpen.value = true;
    };
    const closeHowToPlay = () => {
      isHowToPlayOpen.value = false;
    };
    const userAnswer = ref('');
    const answerInput = ref<HTMLInputElement | null>(null);

    const viewport = window.visualViewport;
    const viewportStyle = ref({});
    // Some phones pan the visual viewport while others resize the whole page.
    function fitViewport() {
      if (!viewport || viewport.scale !== 1) return;
      const coveredBottom = window.innerHeight - viewport.height - viewport.offsetTop;
      viewportStyle.value = {
        'height': viewport.height + 'px',
        'top': viewport.offsetTop + 'px',
        '--covered-bottom': Math.max(0, coveredBottom) + 'px',
      };
    }
    fitViewport();
    viewport?.addEventListener('resize', fitViewport);
    viewport?.addEventListener('scroll', fitViewport);

    watch(() => gameState.value.currentQuestionIndex, () => {
      userAnswer.value = '';
    });
    watch(answerInput, (input) => {
      if (!input || window.matchMedia('(pointer: coarse)').matches || isHowToPlayOpen.value) return;
      if (document.activeElement === document.body) input.focus({ preventScroll: true });
    }, { flush: 'post' });

    const confetti = useConfetti();

    watch(
      () => gameState.value?.winner,
      (winner) => {
        if (winner && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          confetti.fire();
        }
      }
    );

    onBeforeUnmount(() => {
      viewport?.removeEventListener('resize', fitViewport);
      viewport?.removeEventListener('scroll', fitViewport);
    });

    const game = useGame({
      socket: props.socket as any,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => !!gameState.value?.winner,
      lobbyRoute: '/trivia/lobby',
      onGameState: (newState: GameState, { setReady }) => {
        if (!newState.winner || newState.triviaOptions?.aiGenerationError) setReady(false);
        gameState.value = newState;
      },
    });

    return {
      ...game,
      gameState,
      isHowToPlayOpen,
      openHowToPlay,
      closeHowToPlay,
      viewportStyle,
      userAnswer,
      answerInput,
      confetti,
    };
  },
  computed: {
    isValidGame() {
      return this.roomKey && this.player && this.gameState.players && this.gameState.players.length >= 1;
    },
    gameOver() {
      return !!this.gameState.winner;
    },
    phase() {
      return this.gameState.phase;
    },
    players() {
      return this.gameState.players || [];
    },
    currentQuestionIndex() {
      return this.gameState.currentQuestionIndex || 0;
    },
    totalQuestions() {
      return this.gameState.totalQuestions;
    },
    currentQuestion() {
      return this.gameState.currentQuestion;
    },
    isSolo(): boolean {
      return this.players.length <= 1;
    },
    displayChars(): string[] {
      return (this.gameState.answerDisplay || '').split('');
    },
    wordGroups(): string[][] {
      const groups: string[][] = [];
      let word: string[] = [];
      for (const ch of this.displayChars) {
        if (ch === ' ') {
          if (word.length) {
            groups.push(word);
            word = [];
          }
          groups.push([' ']);
        } else {
          word.push(ch);
        }
      }
      if (word.length) groups.push(word);
      return groups;
    },
    solverName(): string {
      if (this.gameState.solvedBy === null) return '';
      const p = this.players.find((pl: any) => pl.player === this.gameState.solvedBy);
      return p?.name || `Player ${this.gameState.solvedBy}`;
    },
    difficultyClass(): string {
      const d = this.currentQuestion?.difficulty;
      if (d === 'easy') return 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/20';
      if (d === 'medium') return 'text-amber-600 dark:text-amber-400 bg-amber-500/20';
      if (d === 'hard') return 'text-rose-600 dark:text-rose-400 bg-rose-500/20';
      return 'text-neo-text/75 bg-slate-100 dark:bg-slate-800';
    },
    sortedPlayers(): any[] {
      const list = [...this.players];
      return list.sort((a, b) => {
        const scoreA = this.gameState.scores?.[a.player] || 0;
        const scoreB = this.gameState.scores?.[b.player] || 0;
        return scoreB - scoreA;
      });
    },
  },
  methods: {
    rank(num: number) {
      return 1 + this.players.filter((p) => this.gameState.scores[p.player] > this.gameState.scores[num]).length;
    },
    playerLabel(num: number) {
      return `Player ${num}`;
    },
    getDotClass(playerNum: number) {
      const dots = ['bg-violet-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-cyan-500', 'bg-pink-500', 'bg-orange-500', 'bg-blue-500'];
      return dots[(playerNum - 1) % dots.length];
    },
    getScoreCardClass(playerNum: number) {
      if (this.gameState.solvedBy === playerNum) {
        return 'bg-emerald-500 text-black border-2 border-black font-black';
      }
      if (this.player === playerNum) {
        return 'bg-neo-secondary text-black border-2 border-black font-black';
      }
      return 'bg-white dark:bg-neo-card-bg text-neo-text border-2 border-black opacity-70 font-black';
    },
    displayCharClass(ch: string, _idx: number) {
      if (ch === '_') return 'text-neo-text/80 font-black';
      if (this.phase === 'solved') {
        if (this.gameState.solvedBy === this.player) return 'text-emerald-600 dark:text-emerald-400 font-black';
        return 'text-amber-600 dark:text-amber-400 font-black';
      }
      return 'text-violet-600 dark:text-violet-400 font-black';
    },
    submitAnswer() {
      const answer = (this.userAnswer || '').trim();
      if (!answer || this.gameOver || !this.socket || this.gameState.solvedBy !== null) return;
      if (this.phase !== 'revealing' && this.phase !== 'question-intro') return;
      const submission: TriviaSubmission = {
        questionIndex: this.currentQuestionIndex,
        action: 'submit-answer',
        answer,
      };
      this.socket.emit('make-move', { roomKey: this.roomKey, ...submission });
      this.userAnswer = '';
      this.answerInput?.focus({ preventScroll: true });
    },
  },
});
</script>

<style scoped>
.blanks { max-height: min(8rem, 25dvh); }
.trivia { container-type: size; }
@media (pointer: coarse), (max-width: 767px) {
  /* Centering moves the entire question when the keyboard changes the height. */
  .question-card { margin-block: 0; }
}
@media (max-width: 767px) {
  .chat-space { padding-bottom: max(0.5rem, 5rem - var(--covered-bottom, 0px)); }
}
@container (max-height: 460px) {
  .scores { display: none; }
  .question-card { padding: 0.5rem; }
  .blanks { max-height: 3rem; padding-block: 0.25rem; }
}
@media (prefers-reduced-motion: reduce) {
  .trivia * { animation: none !important; transition: none !important; }
}
</style>
