<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { Socket } from 'socket.io-client';
import type { WordBombGameState } from '../../types/shared.js';
import { useGame } from '../../composables/useGame.js';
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
const help = ref(false);
const word = ref('');
const input = ref<HTMLInputElement>();
const myTurn = computed(() => !state.value?.winner && state.value?.currentPlayer === props.player);
const name = (number: number) => state.value.players.find((p) => p.player === number)?.name;
const { ready, newGame } = useGame({
  socket: props.socket,
  player: props.player,
  roomKey: props.roomKey,
  gameState: state,
  gameOver: () => !!state.value?.winner,
  lobbyRoute: '/word-bomb/lobby',
});

function focusWord() {
  if (myTurn.value && !help.value) input.value?.focus();
}
watch(myTurn, () => {
  word.value = '';
  focusWord();
}, { flush: 'post' });
watch(help, focusWord, { flush: 'post' });
onMounted(focusWord);

function submit() {
  if (!myTurn.value || !word.value.trim()) return;
  props.socket.emit('make-move', { roomKey: props.roomKey, word: word.value });
  input.value?.select();
}
</script>

<template>
  <main v-if="state?.players?.length" class="mx-auto w-full max-w-2xl p-3 sm:p-6 pb-20 space-y-4 text-center text-neo-text font-bold">
    <header class="flex items-center justify-between">
      <button class="neo-btn bg-neo-card-bg size-11 text-xl" aria-label="How to Play" title="How to Play" @click="help = true">?</button>
      <h1 class="text-2xl font-black uppercase tracking-tight">Word Bomb</h1>
      <router-link to="/menu" class="neo-btn bg-neo-card-bg px-3 py-2">Exit</router-link>
    </header>

    <section class="neo-border neo-shadow-sm bg-neo-card-bg p-4 sm:p-6">
      <p v-if="state.lastHit" role="status" class="bg-red-600 text-white font-black p-2 mb-3">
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
        <p aria-live="polite" class="truncate font-black text-lg">
          {{ myTurn ? 'Your turn!' : name(state.currentPlayer) + ' has the bomb' }}
          <span v-if="state.urgent" class="sr-only">Time is running low!</span>
        </p>
        <div class="relative mx-auto w-44 sm:w-52 my-3" :class="{ urgent: state.urgent }">
          <svg viewBox="0 0 200 220" aria-hidden="true">
            <path d="M99 62 Q94 10 128 26 T164 23" stroke="#ef8332" stroke-width="8" fill="none" />
            <path d="M164 0l5 15 16-6-10 14 14 9-18-1-2 17-8-16-14 8 7-14-13-10 17 2z" fill="#ffce29" stroke="#ef6222" stroke-width="3" />
            <rect x="76" y="44" width="48" height="28" fill="#424252" stroke="black" stroke-width="5" />
            <circle cx="100" cy="132" r="83" class="shell" stroke="black" stroke-width="6" />
            <path d="M47 101Q58 78 84 73" stroke="white" opacity=".45" stroke-width="9" stroke-linecap="round" fill="none" />
          </svg>
          <strong class="absolute inset-x-0 top-[60%] -translate-y-1/2 text-5xl font-black text-amber-300 tracking-wide">{{ state.prompt }}</strong>
        </div>
        <form v-if="myTurn" class="flex gap-2" @submit.prevent="submit">
          <input ref="input" v-model="word" :placeholder="'Word starting with ' + state.prompt" :aria-label="'Word starting with ' + state.prompt"
            class="neo-border-2 flex-1 min-w-0 p-3 bg-white text-black uppercase placeholder:normal-case" maxlength="32"
            autocomplete="off" autocapitalize="off" autocorrect="off" :spellcheck="false" />
          <button class="neo-btn bg-neo-secondary text-black px-5 uppercase font-black" :disabled="!word.trim()">Pass</button>
        </form>
        <p v-else class="py-3">{{ state.lives[player] ? 'Think of a word while you wait' : 'You’re out. Watching the match' }} <WaitingIndicator /></p>
      </template>
      <p v-if="state.usedWords.length" class="mt-3 text-sm break-all">Last word · <strong class="uppercase">{{ state.usedWords.at(-1) }}</strong></p>
    </section>

    <ul class="grid grid-cols-2 sm:grid-cols-4 gap-2">
      <li v-for="p in state.players" :key="p.id" class="neo-border-2 p-2 min-w-0"
        :class="[state.currentPlayer === p.player ? 'bg-amber-300 text-black' : 'bg-neo-card-bg', { 'opacity-60': !state.lives[p.player] }]">
        <div class="truncate text-sm">{{ p.name }}{{ p.player === player ? ' (you)' : '' }}</div>
        <span v-if="state.lives[p.player]" class="text-red-600 text-xl tracking-wider" :aria-label="state.lives[p.player] + ' lives'">{{ '♥'.repeat(state.lives[p.player]) }}</span>
        <span v-else>Out</span>
      </li>
    </ul>
    <HowToPlayModal :is-open="help" game-id="word-bomb" @close="help = false" />
  </main>
</template>

<style scoped>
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
