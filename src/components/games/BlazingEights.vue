<template>
  <div
    v-if="isValidGame"
    class="blazing-page flex-grow flex flex-col items-center min-h-full p-2 sm:p-4 pb-16 sm:pb-4 pb-safe select-none bg-transparent"
  >
    <!-- Header (matches SnakesLadders / SpotIt shared layout) -->
    <div class="w-full max-w-3xl flex items-center justify-between gap-2 mb-2 flex-shrink-0">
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
          Blazing Eights
        </h1>
        <span class="text-[10px] sm:text-xs text-neo-text/60 font-bold uppercase tracking-wider truncate max-w-full">
          {{ gameState.direction === 1 ? '↻ Clockwise' : '↺ Counter-Clockwise' }}
          <template v-if="gameState.turnTimerSeconds > 0">
            · {{ gameState.turnTimerSeconds }}s Turn Timer
          </template>
        </span>
      </div>

      <router-link
        to="/menu"
        class="text-neo-text/70 hover:text-neo-accent transition-colors p-2 sm:p-1.5 min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 rounded-none flex items-center justify-center cursor-pointer neo-border-2 bg-white dark:bg-neo-card-bg shadow-sm flex-shrink-0 touch-manipulation"
        title="Leave Game"
        aria-label="Leave Game"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
      </router-link>
    </div>

    <!-- Turn / Winner Banner & Players Strip -->
    <div class="w-full max-w-3xl mb-2.5 flex-shrink-0 space-y-2">
      <!-- Winner State -->
      <div
        v-if="gameOver"
        class="bg-green-500/20 neo-border neo-shadow-sm p-3 sm:p-4 text-center space-y-3 animate-pop-in"
      >
        <div class="text-neo-text font-black uppercase text-base sm:text-xl break-words">
          👑 {{ gameState.winner }} Wins!
        </div>
        <div class="flex flex-wrap items-center justify-center gap-2">
          <button
            @click="handleNewGame"
            :disabled="waiting"
            class="px-5 py-2.5 bg-neo-secondary text-black font-black uppercase text-xs sm:text-sm neo-btn rounded-none flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <template v-if="waiting">
              <span>Waiting</span>
              <WaitingIndicator />
            </template>
            <template v-else>
              Play Again
            </template>
          </button>
          <router-link
            to="/menu"
            class="px-4 py-2.5 bg-white dark:bg-neo-card-bg text-neo-text font-black uppercase text-xs sm:text-sm neo-btn rounded-none"
          >
            Back to Menu
          </router-link>
        </div>
      </div>

      <!-- Active Turn Bar -->
      <div
        v-else
        class="flex justify-between items-center gap-2 bg-white dark:bg-neo-card-bg px-3 py-2 neo-border neo-shadow-sm text-xs sm:text-sm text-neo-text"
        :class="isMyTurn ? 'ring-2 ring-neo-secondary' : ''"
      >
        <div class="flex items-center gap-2 min-w-0 flex-1">
          <span
            class="w-3 h-3 rounded-full border border-black shrink-0 animate-pulse"
            :style="{ backgroundColor: getPlayerColor(gameState.currentPlayer) }"
          ></span>
          <span class="font-black uppercase truncate">
            {{ isMyTurn ? 'Your Turn!' : `Turn: ${activePlayerName}` }}
          </span>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <span
            v-if="gameState.turnTimerSeconds > 0 && remainingSeconds !== null"
            class="px-2 py-0.5 font-mono font-black text-xs neo-border-2"
            :class="remainingSeconds <= 5 ? 'bg-red-500 text-white animate-pulse' : 'bg-neo-secondary text-black'"
          >
            {{ remainingSeconds }}s
          </span>
          <span class="font-bold text-neo-text/70 whitespace-nowrap">
            You: <span class="font-black" :style="{ color: getPlayerColor(player) }">P{{ player }}</span>
          </span>
        </div>
      </div>

      <!-- Player Order Strip -->
      <div class="flex flex-nowrap items-center gap-1 overflow-x-auto pb-1">
        <template v-for="(p, idx) in orderedPlayers" :key="'seat-' + p.player">
          <div
            class="flex items-center gap-1.5 px-2.5 py-1.5 border-2 border-black text-xs font-black shrink-0 transition-colors"
            :class="[
              gameState.currentPlayer === p.player && !gameOver
                ? 'bg-neo-secondary text-black neo-shadow-sm'
                : 'bg-white dark:bg-neo-card-bg text-neo-text opacity-85',
              p.player === player ? 'underline decoration-2 underline-offset-2' : ''
            ]"
          >
            <span
              class="w-2.5 h-2.5 rounded-full border border-black shrink-0"
              :style="{ backgroundColor: getPlayerColor(p.player) }"
            ></span>
            <span class="max-w-[84px] truncate">{{ p.name || `P${p.player}` }}</span>
            <span
              class="px-1.5 py-0.5 text-[10px] font-mono border border-black leading-none"
              :class="getHandCount(p.player) === 1 && !gameOver ? 'bg-red-600 text-white animate-pulse' : 'bg-black/10 dark:bg-white/15'"
            >
              {{ getHandCount(p.player) }}
            </span>
          </div>
          <span
            v-if="idx < orderedPlayers.length - 1"
            class="text-neo-text/50 font-black text-xs px-0.5 shrink-0"
            aria-hidden="true"
          >
            {{ gameState.direction === 1 ? '→' : '←' }}
          </span>
        </template>
      </div>
    </div>

    <!-- Center Table Arena -->
    <div class="w-full max-w-3xl bg-white/85 dark:bg-neo-card-bg neo-border neo-shadow p-3 sm:p-5 mb-3 flex-shrink-0">
      <div class="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8">
        <!-- Draw Pile + Pass Button -->
        <div class="flex items-center gap-3">
          <button
            type="button"
            @click="drawCard"
            :disabled="!canDraw"
            class="relative w-24 h-36 sm:w-28 sm:h-40 neo-border rounded-none flex flex-col items-center justify-center gap-1.5 transition-transform select-none touch-manipulation"
            :class="[
              canDraw
                ? 'bg-zinc-900 text-white cursor-pointer hover:-translate-y-1 active:translate-y-0 neo-shadow-sm ring-2 ring-neo-secondary'
                : 'bg-zinc-800/80 text-white/60 cursor-not-allowed'
            ]"
            :aria-label="`Draw card (${gameState.drawPileCount} remaining)`"
          >
            <div class="w-16 h-24 sm:w-20 sm:h-28 border-2 border-dashed border-neo-secondary/60 flex flex-col items-center justify-center p-1">
              <span class="text-2xl sm:text-3xl font-black text-neo-secondary leading-none">8</span>
              <span class="text-[9px] font-black uppercase tracking-widest text-white/80 mt-1">
                {{ canDraw ? 'Draw' : 'Deck' }}
              </span>
            </div>
            <span class="absolute -bottom-2 -right-2 px-2 py-0.5 bg-neo-secondary text-black border-2 border-black text-[11px] font-mono font-black">
              {{ gameState.drawPileCount }}
            </span>
          </button>

          <!-- Pass Button (only shown after drawing a playable card) -->
          <button
            v-if="isMyTurn && gameState.pendingDrawnCardId && !gameOver"
            type="button"
            @click="passTurn"
            class="px-3.5 py-2.5 bg-neo-accent text-black font-black uppercase text-xs neo-btn rounded-none touch-manipulation"
          >
            Pass Turn
          </button>
        </div>

        <!-- Active Suit Indicator -->
        <div class="flex flex-col items-center gap-1.5">
          <span class="text-[10px] font-black uppercase tracking-widest text-neo-text/60">Active Suit</span>
          <div
            class="flex items-center gap-2 px-3.5 py-2 border-3 border-black text-white font-black uppercase text-xs sm:text-sm neo-shadow-sm"
            :style="{ backgroundColor: suitMeta(gameState.activeSuit).color }"
          >
            <span class="text-lg leading-none">{{ suitMeta(gameState.activeSuit).symbol }}</span>
            <span>{{ suitMeta(gameState.activeSuit).label }}</span>
          </div>
          <span class="text-[10px] font-bold text-neo-text/60">
            {{ gameState.direction === 1 ? 'Next ↻' : 'Next ↺' }} {{ nextSeatName }}
          </span>
        </div>

        <!-- Discard Pile -->
        <div class="relative flex items-center justify-center">
          <!-- Previous card peek underneath -->
          <div
            v-if="previousDiscard"
            class="absolute -left-2 -top-1 w-24 h-36 sm:w-28 sm:h-40 border-3 border-black opacity-40 -rotate-6 pointer-events-none"
            :style="{ backgroundColor: cardSurfaceColor(previousDiscard) }"
          ></div>

          <!-- Top Discard Card -->
          <div
            v-if="gameState.topCard"
            :key="gameState.topCard.id"
            class="relative w-24 h-36 sm:w-28 sm:h-40 neo-border neo-shadow-sm flex flex-col justify-between p-2 text-white animate-pop-in"
            :style="{ backgroundColor: cardSurfaceColor(gameState.topCard) }"
          >
            <div class="flex items-center justify-between text-xs sm:text-sm font-black leading-none">
              <span>{{ cardCornerLabel(gameState.topCard) }}</span>
              <span>{{ cardSuitSymbol(gameState.topCard) }}</span>
            </div>

            <div class="flex flex-col items-center justify-center text-center">
              <span class="text-3xl sm:text-4xl font-black leading-none drop-shadow-[2px_2px_0px_rgba(0,0,0,0.45)]">
                {{ cardCenterGlyph(gameState.topCard) }}
              </span>
              <span
                v-if="cardActionTag(gameState.topCard)"
                class="mt-1 px-1.5 py-0.5 bg-black/80 text-neo-secondary text-[9px] font-black uppercase tracking-wider"
              >
                {{ cardActionTag(gameState.topCard) }}
              </span>
            </div>

            <div class="flex items-center justify-between text-xs sm:text-sm font-black leading-none rotate-180">
              <span>{{ cardCornerLabel(gameState.topCard) }}</span>
              <span>{{ cardSuitSymbol(gameState.topCard) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Last Action Ticker -->
      <div class="mt-3 pt-2.5 border-t-2 border-neo-border/30 text-center text-xs sm:text-sm font-bold text-neo-text min-h-[1.5rem]">
        {{ actionFeedText }}
      </div>
    </div>

    <!-- Player's Hand Tray -->
    <div class="w-full max-w-3xl flex-grow flex flex-col">
      <div class="flex items-center justify-between gap-2 mb-2">
        <div class="flex items-center gap-2">
          <h2 class="text-xs sm:text-sm font-black uppercase tracking-wider text-neo-text">
            Your Hand ({{ myHand.length }})
          </h2>
          <span
            v-if="isMyTurn && !gameOver"
            class="text-[10px] sm:text-xs font-bold px-2 py-0.5 bg-neo-secondary text-black border border-black"
          >
            {{ handHintText }}
          </span>
        </div>

        <button
          type="button"
          @click="sortHand = !sortHand"
          class="text-[10px] sm:text-xs font-black uppercase px-2.5 py-1 border-2 border-black bg-white dark:bg-neo-card-bg text-neo-text cursor-pointer hover:bg-neo-secondary hover:text-black transition-colors"
        >
          {{ sortHand ? 'Sorted' : 'Sort Hand' }}
        </button>
      </div>

      <div class="bg-white/60 dark:bg-neo-card-bg/60 neo-border p-2.5 sm:p-3 flex flex-wrap justify-center gap-2 sm:gap-2.5 min-h-[140px]">
        <button
          v-for="card in displayedHand"
          :key="card.id"
          type="button"
          @click="onCardClick(card)"
          :disabled="!isCardInteractive(card)"
          class="hand-card relative w-[74px] h-[110px] sm:w-[88px] sm:h-[128px] border-3 border-black flex flex-col justify-between p-1.5 sm:p-2 text-white text-left transition-all duration-150 select-none touch-manipulation"
          :class="[
            isCardInteractive(card)
              ? 'cursor-pointer -translate-y-1.5 hover:-translate-y-3 neo-shadow-sm ring-2 ring-neo-secondary'
              : isMyTurn && !gameOver
                ? 'opacity-45 cursor-not-allowed translate-y-0.5'
                : 'opacity-95 cursor-default',
            gameState.pendingDrawnCardId === card.id ? 'ring-4 ring-neo-accent' : ''
          ]"
          :style="{ backgroundColor: cardSurfaceColor(card) }"
          :aria-label="describeCard(card)"
        >
          <span
            v-if="gameState.pendingDrawnCardId === card.id"
            class="absolute -top-2.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-neo-accent text-black border border-black text-[8px] font-black uppercase whitespace-nowrap"
          >
            New
          </span>

          <div class="flex items-center justify-between text-[11px] sm:text-xs font-black leading-none">
            <span>{{ cardCornerLabel(card) }}</span>
            <span>{{ cardSuitSymbol(card) }}</span>
          </div>

          <div class="flex flex-col items-center justify-center text-center">
            <span class="text-2xl sm:text-3xl font-black leading-none drop-shadow-[1px_1px_0px_rgba(0,0,0,0.45)]">
              {{ cardCenterGlyph(card) }}
            </span>
            <span
              v-if="cardActionTag(card)"
              class="mt-0.5 px-1 py-0.5 bg-black/80 text-neo-secondary text-[8px] font-black uppercase tracking-wide leading-none"
            >
              {{ cardActionTag(card) }}
            </span>
          </div>

          <div class="flex items-center justify-between text-[11px] sm:text-xs font-black leading-none rotate-180">
            <span>{{ cardCornerLabel(card) }}</span>
            <span>{{ cardSuitSymbol(card) }}</span>
          </div>
        </button>

        <div
          v-if="myHand.length === 0"
          class="flex items-center justify-center text-xs sm:text-sm font-black uppercase text-neo-text/60 py-6"
        >
          Hand empty!
        </div>
      </div>

      <!-- Compact Action Legend -->
      <div class="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] sm:text-[11px] font-bold text-neo-text/65">
        <span><strong class="text-neo-text">8</strong> Wild Suit</span>
        <span><strong class="text-neo-text">⇄</strong> Swap Hands</span>
        <span><strong class="text-neo-text">K</strong> All Draw +1</span>
        <span><strong class="text-neo-text">Q</strong> Reverse</span>
        <span><strong class="text-neo-text">J</strong> Skip</span>
      </div>
    </div>

    <!-- Wild 8 Suit Picker Modal (reuses BaseModal) -->
    <BaseModal
      :is-open="!!pendingWildCard"
      title="Wild 8 — Choose Suit"
      subtitle="Pick the active suit for the next player"
      max-width="max-w-sm"
      @close="pendingWildCard = null"
    >
      <div class="grid grid-cols-2 gap-3 py-1">
        <button
          v-for="suit in suits"
          :key="suit"
          type="button"
          @click="confirmWildSuit(suit)"
          class="flex flex-col items-center justify-center gap-1 py-4 px-3 text-white font-black uppercase text-sm neo-btn rounded-none cursor-pointer touch-manipulation"
          :style="{ backgroundColor: suitMeta(suit).color }"
        >
          <span class="text-3xl leading-none">{{ suitMeta(suit).symbol }}</span>
          <span>{{ suitMeta(suit).label }}</span>
        </button>
      </div>
    </BaseModal>

    <!-- How to Play Modal (reuses shared HowToPlayModal) -->
    <HowToPlayModal
      :is-open="isHowToPlayOpen"
      game-id="blazing-eights"
      @close="isHowToPlayOpen = false"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { Socket } from 'socket.io-client';
import { useGame } from '../../composables/useGame.js';
import { useConfetti } from '../../composables/useConfetti.js';
import type {
  BlazingEightsCard,
  BlazingEightsGameState as GameState,
  BlazingEightsSuit,
} from '../../types/shared.js';
import WaitingIndicator from '../ui/WaitingIndicator.vue';
import BaseModal from '../ui/BaseModal.vue';
import HowToPlayModal from '../modals/HowToPlayModal.vue';

const SUIT_INFO: Record<BlazingEightsSuit, { symbol: string; label: string; color: string; order: number }> = {
  hearts: { symbol: '♥', label: 'Hearts', color: '#dc2626', order: 0 },
  spades: { symbol: '♠', label: 'Spades', color: '#2563eb', order: 1 },
  clubs: { symbol: '♣', label: 'Clubs', color: '#15803d', order: 2 },
  diamonds: { symbol: '♦', label: 'Diamonds', color: '#d97706', order: 3 },
};

const RANK_ORDER: Record<string, number> = {
  A: 1,
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 7,
  9: 9,
  10: 10,
  J: 11,
  Q: 12,
  K: 13,
  8: 14,
  swap: 15,
};

const PLAYER_COLORS = [
  '#e11d48',
  '#2563eb',
  '#16a34a',
  '#d97706',
  '#9333ea',
  '#0891b2',
  '#db2777',
  '#4f46e5',
];

export default defineComponent({
  name: 'BlazingEights',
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
    const gameState = ref<GameState>(
      props.initialGameState || {
        players: [],
        currentPlayer: 1,
        direction: 1,
        activeSuit: 'hearts',
        discardPile: [],
        topCard: null,
        drawPileCount: 0,
        myHand: [],
        handCounts: {},
        pendingDrawnCardId: null,
        turnTimerSeconds: 0,
        turnDeadline: null,
        winner: '',
        winnerPlayer: null,
        totalMoves: 0,
        lastAction: null,
      }
    );

    const isHowToPlayOpen = ref(false);
    const pendingWildCard = ref<BlazingEightsCard | null>(null);
    const sortHand = ref(false);
    const waiting = ref(false);
    const nowMs = ref(Date.now());
    let ticker: ReturnType<typeof setInterval> | null = null;

    const confetti = useConfetti();

    const game = useGame({
      socket: props.socket as any,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => !!gameState.value?.winner,
      lobbyRoute: '/blazing-eights/lobby',
      onGameState: (newState: GameState) => {
        const hadWinner = !!gameState.value?.winner;
        gameState.value = newState;

        if (newState.totalMoves === 0) {
          waiting.value = false;
          pendingWildCard.value = null;
        }

        if (newState.currentPlayer !== props.player) {
          pendingWildCard.value = null;
        }

        if (newState.winner && !hadWinner) {
          setTimeout(() => confetti.fire(), 250);
        }
      },
      onPlayerReady: (data: { player: number }) => {
        if (data.player === props.player) {
          waiting.value = true;
        }
      },
    });

    onMounted(() => {
      ticker = setInterval(() => {
        nowMs.value = Date.now();
      }, 250);
    });

    onBeforeUnmount(() => {
      if (ticker) clearInterval(ticker);
    });

    const isValidGame = computed(() => Boolean(props.roomKey && gameState.value?.players?.length));
    const gameOver = computed(() => Boolean(gameState.value?.winner));
    const isMyTurn = computed(() => !gameOver.value && gameState.value?.currentPlayer === props.player);
    const myHand = computed<BlazingEightsCard[]>(() => gameState.value?.myHand || []);

    const displayedHand = computed<BlazingEightsCard[]>(() => {
      const cards = [...myHand.value];
      if (!sortHand.value) return cards;
      return cards.sort((a, b) => {
        const suitA = a.suit === 'wild' ? 99 : SUIT_INFO[a.suit].order;
        const suitB = b.suit === 'wild' ? 99 : SUIT_INFO[b.suit].order;
        if (suitA !== suitB) return suitA - suitB;
        return (RANK_ORDER[a.rank] ?? 0) - (RANK_ORDER[b.rank] ?? 0);
      });
    });

    const orderedPlayers = computed(() =>
      [...(gameState.value?.players || [])].sort((a, b) => a.player - b.player)
    );

    const activePlayerName = computed(() => {
      const active = gameState.value?.players?.find((p) => p.player === gameState.value.currentPlayer);
      return active?.name || `Player ${gameState.value?.currentPlayer ?? 1}`;
    });

    const nextSeatName = computed(() => {
      const list = orderedPlayers.value;
      if (list.length < 2) return '';
      const idx = list.findIndex((p) => p.player === gameState.value.currentPlayer);
      if (idx === -1) return '';
      const step = gameState.value.direction === 1 ? 1 : -1;
      const next = list[(idx + step + list.length) % list.length];
      return next?.name || `P${next?.player}`;
    });

    const previousDiscard = computed<BlazingEightsCard | null>(() => {
      const pile = gameState.value?.discardPile || [];
      return pile.length >= 2 ? pile[pile.length - 2] : null;
    });

    const remainingSeconds = computed<number | null>(() => {
      if (!gameState.value?.turnDeadline || !gameState.value?.turnTimerSeconds || gameOver.value) {
        return null;
      }
      return Math.max(0, Math.ceil((gameState.value.turnDeadline - nowMs.value) / 1000));
    });

    const isCardPlayable = (card: BlazingEightsCard): boolean => {
      if (card.rank === '8' || card.rank === 'swap') return true;
      const top = gameState.value?.topCard;
      if (!top) return true;
      if (card.suit === gameState.value.activeSuit) return true;
      if (top.rank !== '8' && top.rank !== 'swap' && card.rank === top.rank) return true;
      return false;
    };

    const isCardInteractive = (card: BlazingEightsCard): boolean => {
      if (!isMyTurn.value || gameOver.value) return false;
      if (gameState.value.pendingDrawnCardId) {
        return card.id === gameState.value.pendingDrawnCardId && isCardPlayable(card);
      }
      return isCardPlayable(card);
    };

    const canDraw = computed(() => isMyTurn.value && !gameOver.value && !gameState.value.pendingDrawnCardId);

    const handHintText = computed(() => {
      if (gameState.value.pendingDrawnCardId) {
        return 'Play drawn card or pass';
      }
      const hasAnyPlayable = myHand.value.some((c) => isCardPlayable(c));
      return hasAnyPlayable ? 'Tap a highlighted card or draw' : 'No match — tap Deck to draw';
    });

    const actionFeedText = computed(() => {
      const act = gameState.value?.lastAction;
      if (!act) return 'Match the active suit or rank — or drop a Wild 8 or Swap!';

      if (act.type === 'draw') {
        return `${act.playerName} drew a card...`;
      }
      if (act.type === 'draw-pass') {
        return `${act.playerName} drew a card and passed.`;
      }
      if (act.type === 'pass') {
        return `${act.playerName} passed their turn.`;
      }
      if (act.type === 'timeout-draw') {
        return `⏱️ ${act.playerName} ran out of time and drew a penalty card!`;
      }
      if (act.type === 'play' && act.card) {
        if (act.card.rank === '8' && act.chosenSuit) {
          const s = SUIT_INFO[act.chosenSuit];
          return `${act.playerName} played Wild 8 → ${s.symbol} ${s.label}!`;
        }
        if (act.card.rank === 'swap') {
          if (act.affectedPlayerName) {
            return `⇄ ${act.playerName} played Swap and traded hands with ${act.affectedPlayerName}!`;
          }
          return `⇄ ${act.playerName} played Swap!`;
        }
        if (act.card.rank === 'K') {
          return `🤠 ${act.playerName} played Quick Draw (K) — all opponents drew +1!`;
        }
        if (act.card.rank === 'Q') {
          if (act.skippedPlayerName) {
            return `🔄 ${act.playerName} played Wrong Way (Q) — ${act.skippedPlayerName} skipped!`;
          }
          return `🔄 ${act.playerName} played Wrong Way (Q) — direction reversed!`;
        }
        if (act.card.rank === 'J') {
          return `🐎 ${act.playerName} played Giddy Up (J) — ${act.skippedPlayerName || 'next player'} skipped!`;
        }
        const s = act.card.suit !== 'wild' ? SUIT_INFO[act.card.suit] : null;
        return `${act.playerName} played ${act.card.rank}${s ? s.symbol : ''}.`;
      }
      return '';
    });

    const emitMove = (payload: Record<string, any>) => {
      props.socket.emit('make-move', { roomKey: props.roomKey, ...payload });
    };

    const onCardClick = (card: BlazingEightsCard) => {
      if (!isCardInteractive(card)) return;
      if (card.rank === '8') {
        pendingWildCard.value = card;
        return;
      }
      emitMove({ action: 'play', cardId: card.id });
    };

    const confirmWildSuit = (suit: BlazingEightsSuit) => {
      if (!pendingWildCard.value) return;
      const cardId = pendingWildCard.value.id;
      pendingWildCard.value = null;
      emitMove({ action: 'play', cardId, chosenSuit: suit });
    };

    const drawCard = () => {
      if (!canDraw.value) return;
      emitMove({ action: 'draw' });
    };

    const passTurn = () => {
      if (!isMyTurn.value || !gameState.value.pendingDrawnCardId) return;
      emitMove({ action: 'pass' });
    };

    const handleNewGame = () => {
      waiting.value = true;
      game.newGame();
    };

    const getPlayerColor = (playerNum: number): string =>
      PLAYER_COLORS[(playerNum - 1) % PLAYER_COLORS.length] || PLAYER_COLORS[0];

    const getHandCount = (playerNum: number): number =>
      gameState.value?.handCounts?.[playerNum] ?? 0;

    const suitMeta = (suit: BlazingEightsSuit) => SUIT_INFO[suit] || SUIT_INFO.hearts;

    const cardSurfaceColor = (card: BlazingEightsCard): string => {
      if (card.suit === 'wild') {
        return card.rank === 'swap' ? '#7c3aed' : '#18181b';
      }
      return SUIT_INFO[card.suit].color;
    };

    const cardCornerLabel = (card: BlazingEightsCard): string =>
      card.rank === 'swap' ? '⇄' : card.rank;

    const cardSuitSymbol = (card: BlazingEightsCard): string => {
      if (card.suit === 'wild') return card.rank === 'swap' ? '⇄' : '★';
      return SUIT_INFO[card.suit].symbol;
    };

    const cardCenterGlyph = (card: BlazingEightsCard): string => {
      if (card.rank === 'swap') return '⇄';
      if (card.rank === '8') return '8';
      return card.rank;
    };

    const cardActionTag = (card: BlazingEightsCard): string => {
      if (card.rank === '8') return 'WILD';
      if (card.rank === 'swap') return 'SWAP';
      if (card.rank === 'K') return '+1 ALL';
      if (card.rank === 'Q') return 'REVERSE';
      if (card.rank === 'J') return 'SKIP';
      return '';
    };

    const describeCard = (card: BlazingEightsCard): string => {
      if (card.rank === '8') return 'Wild 8 — pick any suit';
      if (card.rank === 'swap') return 'Swap Hands — trade hands with next player';
      const s = card.suit !== 'wild' ? SUIT_INFO[card.suit].label : '';
      const tag = cardActionTag(card);
      return `${card.rank} of ${s}${tag ? ` (${tag})` : ''}`;
    };

    return {
      suits: ['hearts', 'spades', 'clubs', 'diamonds'] as BlazingEightsSuit[],
      gameState,
      isHowToPlayOpen,
      pendingWildCard,
      sortHand,
      waiting,
      isValidGame,
      gameOver,
      isMyTurn,
      myHand,
      displayedHand,
      orderedPlayers,
      activePlayerName,
      nextSeatName,
      previousDiscard,
      remainingSeconds,
      canDraw,
      handHintText,
      actionFeedText,
      isCardInteractive,
      onCardClick,
      confirmWildSuit,
      drawCard,
      passTurn,
      handleNewGame,
      getPlayerColor,
      getHandCount,
      suitMeta,
      cardSurfaceColor,
      cardCornerLabel,
      cardSuitSymbol,
      cardCenterGlyph,
      cardActionTag,
      describeCard,
    };
  },
});
</script>

<style scoped>
.hand-card:focus-visible {
  outline: 3px solid var(--color-neo-secondary);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .hand-card {
    transition: none;
  }
}
</style>
