<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import type { Socket } from 'socket.io-client';
import type { StarwakeState } from '../../types/shared.js';
import { useGame } from '../../composables/useGame.js';
import { launch, step, rank, type Point } from '../../utils/starwake.js';
import GameHeader from '../layout/GameHeader.vue';
import WaitingIndicator from '../ui/WaitingIndicator.vue';
import { draw } from '../../utils/starwakeDisplay.js';

const props = defineProps<{
  socket: Socket;
  player: number;
  roomKey: string;
  initialGameState: StarwakeState & { receivedAt?: number };
  connectionStatus?: string;
}>();
const state = computed(() => props.initialGameState);
const { ready, newGame } = useGame({
  socket: props.socket, player: props.player, roomKey: props.roomKey,
  gameState: state, gameOver: () => !!state.value?.winner,
  lobbyRoute: '/starwake/lobby',
  // useSocket supplies both normal updates and reconnect snapshots.
  onGameState() {},
});
const canvas = ref<HTMLCanvasElement>();
let dragTarget: Point | undefined;
let run = launch(1);
let start = 0;
let sent = 0;
let frame = 0;
function play() {
  props.socket.emit('make-move', { roomKey: props.roomKey, seed: state.value.seed, action: 'play' });
}
const hud = ref(stats());
function stats() {
  const { tick, lives, score, wave, spread, shield } = run;
  return { tick, lives, score, wave, spread, shield };
}
const mine = computed(() => state.value.flights[props.player]);
const locked = computed(() => mine.value.surrendered || !mine.value.lives);
const surrendering = ref(false);
const finished = computed(() => locked.value || surrendering.value || !hud.value.lives);
const squad = computed(() => state.value.players.map((p) => ({
  ...p, ...(p.player === props.player && !locked.value ? hud.value : state.value.flights[p.player]),
})).sort(rank));

const holdMs = 2000;
const progress = ref(0);
let heldSince: number | null = null;
let retryAt = 0;
function hold(event: PointerEvent | KeyboardEvent) {
  if (heldSince !== null || finished.value || state.value.startsAt === null) return;
  if (event instanceof PointerEvent) {
    if (event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  } else if (event.repeat) return;
  heldSince = performance.now();
}
function cancelHold() {
  heldSince = null;
  progress.value = 0;
}

function stopDrag() {
  dragTarget = undefined;
}
function releaseControls() {
  stopDrag();
  cancelHold();
}
function steer(e: PointerEvent) {
  const surface = e.currentTarget as HTMLCanvasElement;
  if (e.type === 'pointerdown') surface.setPointerCapture(e.pointerId);
  if (!surface.hasPointerCapture(e.pointerId)) return;
  const rect = surface.getBoundingClientRect();
  dragTarget = { x: (e.clientX - rect.left) * 320 / rect.width,
    y: (e.clientY - rect.top) * 144 / rect.height - (e.pointerType === 'touch' ? 12 : 0) };
}
function begin() {
  const s = state.value;
  if (!s?.flights) return;
  ready.value = !!s.players.find((p) => p.player === props.player)?.ready;
  releaseControls();
  surrendering.value = false;
  retryAt = 0;
  run = launch(s.seed);
  cancelAnimationFrame(frame);
  if (s.startsAt === null) {
    hud.value = stats();
    if (canvas.value) draw(canvas.value.getContext('2d')!, run);
    return;
  }
  const saved = sessionStorage.getItem('starwake');
  if (saved) {
    const snapshot = JSON.parse(saved);
    if (snapshot.startsAt === s.startsAt && snapshot.seed === s.seed) {
      run = snapshot.run;
      surrendering.value = !!snapshot.surrendering;
    }
  }
  sent = 0;
  start = (s.receivedAt ?? Date.now()) + s.startsAt - s.serverNow;
  hud.value = locked.value ? { ...stats(), ...mine.value } : stats();
  loop();
}
function loop() {
  const s = state.value;
  if (!canvas.value || !s?.flights) return;
  if (locked.value || s.winner) {
    draw(canvas.value.getContext('2d')!, run);
    return;
  }
  const now = performance.now();
  const target = Math.floor((Date.now() - start) * 0.06);
  if (!finished.value && run.tick < target) {
    while (run.tick < target && run.lives) step(run, dragTarget);
    hud.value = stats();
  }
  if (heldSince !== null && run.lives) {
    progress.value = Math.min(1, (now - heldSince) / holdMs);
    if (progress.value === 1) {
      surrendering.value = true;
      releaseControls();
    }
  }
  // Keep the final snapshot frozen until the server confirms it, even across reconnects.
  if (finished.value ? now >= retryAt : run.tick - sent >= 24) {
    sessionStorage.setItem('starwake', JSON.stringify({ startsAt: s.startsAt, seed: s.seed, run, surrendering: surrendering.value }));
    if (finished.value) retryAt = now + 1000;
    sent = run.tick;
    if (props.socket.connected) {
      props.socket.emit('make-move', { roomKey: props.roomKey, seed: s.seed, ...hud.value,
        action: surrendering.value ? 'surrender' : undefined });
    }
  }
  draw(canvas.value.getContext('2d')!, run);
  frame = requestAnimationFrame(loop);
}
watch(() => state.value?.startsAt, begin, { flush: 'post' });
onMounted(() => {
  window.addEventListener('blur', releaseControls);
  document.addEventListener('visibilitychange', releaseControls);
  begin();
});
onBeforeUnmount(() => {
  cancelAnimationFrame(frame);
  window.removeEventListener('blur', releaseControls);
  document.removeEventListener('visibilitychange', releaseControls);
});
</script>

<template>
  <main v-if="state?.flights" class="flex grow flex-col items-center p-3 sm:p-5 text-neo-text select-none">
    <GameHeader title="Starwake" :connection-status="connectionStatus" :player="player"
      :game-over="!!state.winner" :winner="state.winner" :game-state="state" :socket="socket" :room-key="roomKey" />
    <div class="layout">
      <section>
        <div class="lcd neo-border neo-shadow-sm">
          <div class="strip">
            <b>{{ String(hud.score).padStart(6,'0') }}</b>
            <span>WAVE {{ hud.wave }}</span>
            <b aria-label="Lives">{{ '\u2665'.repeat(hud.lives) }}{{ '\u2661'.repeat(3-hud.lives) }}</b>
          </div>
          <div class="screen">
            <canvas ref="canvas" width="320" height="144" aria-label="Starwake flight area"
              @pointerdown="steer" @pointermove="steer" @lostpointercapture="stopDrag"/>
            <div v-if="state.startsAt === null" class="overlay" role="status">
              <button v-if="player === 1" class="neo-btn bg-neo-secondary text-black" :disabled="!socket.connected" @click="play">
                <svg aria-hidden="true" viewBox="0 0 16 16" width="18" height="18" fill="currentColor"><path d="M3 1v14l12-7z"/></svg>
                Play
              </button>
              <span v-else>Waiting for the host to play<WaitingIndicator /></span>
            </div>
            <div v-else-if="state.winner || finished" class="overlay results" role="status">
              <strong>{{ state.winner || (!locked ? 'Saving score...' : mine.surrendered ? 'Score locked' : 'Ship lost') }}</strong>
              <button v-if="state.winner" class="neo-btn bg-neo-secondary text-black" :disabled="ready" @click="newGame">
                <template v-if="ready">Waiting for squad<WaitingIndicator /></template>
                <template v-else>Play again</template>
              </button>
              <span v-else-if="locked">Waiting for results<WaitingIndicator /></span>
            </div>
          </div>
          <div class="strip lower">
            <span>{{ hud.wave % 3 === 0 ? 'BOSS SECTOR' : 'AUTO FIRE' }}</span>
            <span>&#9671; Shield {{ hud.shield ? Math.ceil(hud.shield/60)+'s' : '' }}</span>
            <span>&raquo; Spread {{ hud.spread ? Math.ceil(hud.spread/60)+'s' : '' }}</span>
          </div>
        </div>
        <p class="mt-4 text-center text-sm font-bold">Drag to steer. Your ship fires automatically.</p>
        <button v-if="state.startsAt !== null && !finished && !state.winner" type="button"
          class="surrender neo-btn bg-neo-card-bg mx-auto mt-4" :style="{ '--progress': progress }"
          @pointerdown="hold" @pointerup="cancelHold" @pointercancel="cancelHold" @lostpointercapture="cancelHold"
          @keydown.space.prevent="hold" @keydown.enter.prevent="hold" @keyup.space="cancelHold" @keyup.enter="cancelHold"
          @blur="cancelHold" @contextmenu.prevent>
          <span>Hold to surrender (2s)</span>
        </button>
      </section>
      <aside class="self-start bg-neo-card-bg neo-border neo-shadow-sm p-3 sm:p-4">
        <h2 class="text-xl font-black uppercase">Squad</h2>
        <table class="w-full text-right text-sm font-bold tabular-nums">
          <thead class="text-xs text-neo-text/70">
            <tr><th>Pilot</th><th>Wave</th><th>Lives</th><th>Score</th></tr>
          </thead>
          <tbody>
            <tr v-for="p in squad" :key="p.player" :class="{ 'bg-neo-secondary/30': p.player === player }">
              <th scope="row" class="truncate">{{ p.player === player ? 'You' : p.name || 'P'+p.player }}</th>
              <td>{{ p.wave }}</td><td>{{ p.surrendered ? 'Done' : p.lives || 'Out' }}</td><td>{{ p.score }}</td>
            </tr>
          </tbody>
        </table>
        <p class="mt-3 text-xs font-bold text-neo-text/75">Highest score wins. Lives break ties.</p>
      </aside>
    </div>
  </main>
</template>

<style scoped>
.layout { display:grid; width:min(100%,1180px); grid-template-columns:minmax(0,1fr) 284px; gap:24px; margin-block:auto; padding-bottom:24px }
.lcd { background:#d4ed91; color:#142d27; font-family:monospace; font-weight:bold }
.strip { display:flex; justify-content:space-between; align-items:center; font-size:clamp(11px,1.8vw,20px); padding:1% 3%; border-bottom:2px solid }
.lower { border-top:2px solid; border-bottom:none; font-size:clamp(10px,1.4vw,15px) }
.screen { position:relative }
canvas { width:100%; display:block; touch-action:none; image-rendering:pixelated; cursor:crosshair }
.overlay { position:absolute; inset:0; display:grid; place-content:center; justify-items:center; text-align:center; gap:8px; font:900 1rem/1.25 var(--font-sans); pointer-events:none }
.results { background:#d4ed91d9 }
strong { font-size:clamp(18px,3vw,32px); overflow-wrap:anywhere }
button { display:flex; align-items:center; gap:8px; font-size:18px; padding:10px 28px; pointer-events:auto }
.surrender { position:relative; touch-action:none; -webkit-touch-callout:none; padding:10px 18px; font-size:14px; font-weight:800 }
.surrender::before { content:''; position:absolute; inset:0; background:var(--neo-accent); opacity:.55; transform-origin:left; transform:scaleX(var(--progress)) }
.surrender span { position:relative }
th,td { padding:8px 4px; border-bottom:1px solid color-mix(in srgb,var(--neo-text) 20%,transparent) }
th:first-child { max-width:96px; text-align:left }
@media(max-width:880px) { .layout { grid-template-columns:100% } }
@media(max-height:500px) and (orientation:landscape) {
  .layout { width:min(100%,145dvh); grid-template-columns:100% }
  main { padding-block:0 }
}
</style>
