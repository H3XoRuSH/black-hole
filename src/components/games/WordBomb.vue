<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import type { Socket } from 'socket.io-client';
import type { WordBombGameState } from '../../types/shared.js';
import { useGame } from '../../composables/useGame.js';
import { useGameViewport } from '../../composables/useGameViewport.js';
import WaitingIndicator from '../ui/WaitingIndicator.vue';
import HowToPlayModal from '../modals/HowToPlayModal.vue';

const props = defineProps<{
  socket: Socket;
  player: number;
  roomKey: string;
  initialGameState: WordBombGameState;
  connectionStatus?: string;
}>();

const state = ref(props.initialGameState);
const viewportStyle = useGameViewport();
const pending = ref(false);
const error = ref('');
const help = ref(false);
const word = ref('');
const input = ref<HTMLInputElement>();
const myTurn = computed(() => !state.value?.winner && state.value?.currentPlayer === props.player);
const name = (number: number) => state.value.players.find((p) => p.player === number)?.name || 'Player ' + number;
const nextPlayer = computed(() => {
  const { currentPlayer, lives, players } = state.value;
  for (let offset = 1; offset < players.length; offset++) {
    const seat = (currentPlayer + offset - 1) % players.length + 1;
    if (lives[seat]) return seat;
  }
  return null;
});
const { ready, newGame } = useGame({
  socket: props.socket,
  player: props.player,
  roomKey: props.roomKey,
  gameState: state,
  gameOver: () => !!state.value?.winner,
  lobbyRoute: '/word-bomb/lobby',
  onMounted() {
    props.socket.on('invalid-move', rejectWord);
    props.socket.on('disconnect', resetAttempt);
  },
  onBeforeUnmount() {
    props.socket.off('invalid-move', rejectWord);
    props.socket.off('disconnect', resetAttempt);
  },
});

function focusWord() {
  if (!myTurn.value || help.value || document.activeElement?.closest('[contenteditable], textarea, input:not(#bomb-word)')) return;
  input.value?.focus({ preventScroll: true });
  if (error.value) input.value?.select();
}

function resetAttempt() {
  word.value = '';
  error.value = '';
  pending.value = false;
}

function rejectWord({ message }: { message: string }) {
  if (!pending.value || !myTurn.value) return;
  pending.value = false;
  error.value = message;
  nextTick(focusWord);
}

watch([myTurn, () => state.value.prompt], () => {
  resetAttempt();
  focusWord();
}, { flush: 'post' });
watch(help, () => {
  if (!help.value) focusWord();
}, { flush: 'post' });
onMounted(focusWord);

function submit() {
  if (!myTurn.value || pending.value || !props.socket.connected || !word.value.trim()) return;
  pending.value = true;
  error.value = '';
  props.socket.emit('make-move', { roomKey: props.roomKey, word: word.value });
}
</script>

<template>
  <main v-if="state?.players?.length" class="arena fixed inset-x-0 top-0 h-dvh text-center text-neo-text font-bold" :style="viewportStyle">
    <div class="match mx-auto w-full max-w-2xl flex flex-col gap-3 h-full p-3 sm:p-5">
    <header class="flex items-center justify-between">
      <button class="neo-btn bg-neo-card-bg size-11 text-xl" aria-label="How to Play" title="How to Play" @click="help = true">?</button>
      <h1 class="text-2xl font-black uppercase tracking-tight">Word Bomb</h1>
      <router-link to="/menu" class="neo-btn bg-neo-card-bg px-3 py-2">Exit</router-link>
    </header>

    <section class="stage neo-border neo-shadow-sm bg-neo-card-bg p-3 sm:p-5">
      <p v-if="state.lastHit" role="status" class="bg-red-600 text-white font-black px-2 py-1 truncate">
        💥 {{ name(state.lastHit) }} {{ state.lives[state.lastHit] ? 'lost a life!' : 'is out!' }}
      </p>
      <template v-if="state.winner">
        <h2 class="text-3xl font-black py-6 break-words">🏆 {{ name(state.winner) }} wins!</h2>
        <button :disabled="ready" class="neo-btn bg-neo-secondary text-black px-6 py-3 font-black uppercase" @click="newGame">
          <template v-if="ready">Waiting <WaitingIndicator /></template>
          <template v-else>Play Again</template>
        </button>
      </template>
      <template v-else>
        <div class="handoff flex items-center justify-center gap-4 py-3" aria-live="polite" aria-atomic="true">
        <div class="bomb relative shrink-0" :class="{ urgent: state.urgent }">
          <svg viewBox="0 0 200 220" aria-hidden="true">
            <path d="M99 62 Q94 10 128 26 T164 23" stroke="#ef8332" stroke-width="8" fill="none" />
            <path d="M164 0l5 15 16-6-10 14 14 9-18-1-2 17-8-16-14 8 7-14-13-10 17 2z" fill="#ffce29" stroke="#ef6222" stroke-width="3" />
            <rect x="76" y="44" width="48" height="28" fill="#424252" stroke="black" stroke-width="5" />
            <circle cx="100" cy="132" r="83" class="shell" stroke="black" stroke-width="6" />
            <path d="M47 101Q58 78 84 73" stroke="white" opacity=".45" stroke-width="9" stroke-linecap="round" fill="none" />
          </svg>
          <strong class="absolute inset-x-0 top-[60%] -translate-y-1/2 font-black text-amber-300 tracking-wide">{{ state.prompt }}</strong>
        </div>
        <div class="text-left min-w-0">
          <p class="uppercase text-xs tracking-widest">Bomb holder</p>
          <h2 class="truncate text-xl sm:text-3xl font-black">{{ myTurn ? 'Your turn!' : name(state.currentPlayer) }}</h2>
          <p v-if="nextPlayer" class="truncate text-sm">Next up · {{ nextPlayer === player ? 'You' : name(nextPlayer) }}</p>
          <p class="mt-1 px-2 py-1 text-xs uppercase font-black inline-block" :class="state.urgent ? 'bg-red-700 text-white' : 'bg-amber-300 text-black'">
            {{ state.urgent ? 'Low time!' : 'Fuse burning' }}
          </p>
        </div>
        </div>
        <form v-if="myTurn" class="flex gap-2" @submit.prevent="submit">
          <input id="bomb-word" ref="input" :readonly="pending" :aria-invalid="!!error" :aria-describedby="error ? 'bomb-error' : undefined" @input="error = ''" v-model="word" :placeholder="'Starts with ' + state.prompt" :aria-label="'Word starting with ' + state.prompt"
            class="neo-border-2 flex-1 min-w-0 p-3 bg-white text-black uppercase placeholder:normal-case" maxlength="32"
            autocomplete="off" autocapitalize="off" autocorrect="off" :spellcheck="false" />
          <button class="neo-btn bg-neo-secondary text-black px-3 uppercase font-black min-h-11 w-20" :disabled="pending || !word.trim()">{{ pending ? '…' : 'Pass' }}</button>
        </form>
        <p v-else class="py-3">{{ state.lives[player] ? 'Think of a word while you wait' : 'You’re out. Watching the match' }} <WaitingIndicator /></p>
        <p v-if="error" id="bomb-error" role="alert" class="mt-1 text-sm text-red-700 dark:text-red-300">{{ error }}</p>
      </template>
    </section>

    <div class="details min-h-0 overflow-y-auto pb-20 px-1">
    <div v-if="state.recentWords.length" class="flex flex-wrap items-center gap-2 mb-3 text-sm">
      <span>Recent {{ state.prompt }} words</span>
      <strong v-for="(recent, index) in state.recentWords" :key="recent" class="uppercase break-all neo-border-2 px-2"
        :class="index === 0 ? 'bg-amber-300 text-black' : 'bg-neo-card-bg'">{{ recent }}</strong>
    </div>
    <ul class="grid grid-cols-2 sm:grid-cols-4 gap-2">
      <li v-for="p in state.players" :key="p.id" class="neo-border-2 p-2 min-w-0"
        :class="[state.currentPlayer === p.player ? 'bg-amber-300 text-black' : 'bg-neo-card-bg', { 'opacity-60': !state.lives[p.player] }]">
        <div class="truncate text-sm">{{ name(p.player) }}{{ p.player === player ? ' (you)' : '' }}</div>
        <span v-if="state.lives[p.player]" class="text-red-600 text-xl tracking-wider" :aria-label="state.lives[p.player] + ' lives'">{{ '♥'.repeat(state.lives[p.player]) }}</span>
        <span v-else>Out</span>
      </li>
    </ul>
    </div>
    </div>
    <HowToPlayModal :is-open="help" game-id="word-bomb" @close="help = false" />
  </main>
</template>

<style scoped>
.arena { container-type: size; }
.bomb {
  width: min(20cqh, 31cqw, 11rem);
  font-size: min(5cqh, 7.75cqw, 2.75rem);
}
@container (height < 520px) {
  .match { padding: 6px; gap: 6px; }
  .stage { padding: 6px; }
  .handoff { padding-block: 4px; }
  .handoff h2 { font-size: 1.125rem; line-height: 1.25; }
  .bomb { width: 5rem; font-size: 1.25rem; }
}
@container (height < 375px) {
  .match { overflow-y: auto; padding-bottom: 5rem; }
  .details { overflow: visible; }
  .handoff p:first-child { display: none; }
  .bomb { width: 4rem; font-size: 1rem; }
}
.shell {
  fill: #242431;
  transition: fill .3s;
}
.urgent .shell {
  fill: #b91c1c;
  filter: drop-shadow(0 0 5px #ef4444);
}
@media (prefers-reduced-motion: no-preference) {
  .urgent { animation: tick .35s ease-in-out infinite alternate; }
}
@keyframes tick {
  to { transform: scale(1.04) rotate(3deg); }
}
</style>
