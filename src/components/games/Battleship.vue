<template>
  <div v-if="isValidGame" class="flex-grow flex flex-col items-center justify-start min-h-full p-2 sm:p-3 pb-16 sm:pb-4 pb-safe select-none text-neo-text bg-transparent">
    <!-- Tactical Command Header -->
    <GameHeader
      title="Battleship"
      :connection-status="connectionStatus"
      :current-player="gameState.currentPlayer"
      :player="player"
      :game-over="gameOver"
      :winner="gameState.winner"
      :game-state="gameState"
      :socket="socket"
      :room-key="roomKey"
    />

    <!-- Game Log Alert Area -->
    <div class="w-full max-w-lg mt-1 flex-shrink-0 text-center">
      <div v-if="gameState.lastShotResult" class="inline-block bg-white dark:bg-neo-card-bg text-neo-text neo-border-2 px-4 py-1.5 text-xs font-mono shadow-[2px_2px_0px_0px_var(--color-neo-shadow)] rounded-none">
        <span class="text-gray-400">SALVO RADAR:</span>
        <span :class="gameState.lastShotResult.player === 1 ? 'text-blue-600' : 'text-rose-600'" class="font-bold ml-1">
          P{{ gameState.lastShotResult.player }}
        </span>
        <span class="text-gray-500"> fired at </span>
        <span class="text-amber-600 font-bold">
          {{ String.fromCharCode(65 + gameState.lastShotResult.col) }}{{ gameState.lastShotResult.row + 1 }}
        </span>
        <span :class="gameState.lastShotResult.hit ? 'text-rose-600 font-bold' : 'text-gray-400'">
          - {{ gameState.lastShotResult.hit ? 'HIT!' : 'MISS' }}
        </span>
        <span v-if="gameState.lastShotResult.sunkShipName" class="text-red-600 font-extrabold ml-1">
          ({{ gameState.lastShotResult.sunkShipName }} SUNK!)
        </span>
      </div>
    </div>

    <!-- MAIN INTERFACE -->
    <div class="flex-grow flex flex-col items-center justify-start sm:justify-center py-2 w-full min-h-0">
      <!-- 1. FLEET PLACEMENT PHASE -->
      <div v-if="gameState.phase === 'placement'" class="flex flex-col md:flex-row items-center justify-start md:justify-center gap-4 sm:gap-6 w-full max-w-5xl p-1 sm:p-2">
        <div v-if="hasPlaced" class="flex flex-col items-center justify-center p-8 bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm max-w-md text-center rounded-none">
          <svg class="w-16 h-16 text-emerald-500 mb-4 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
          </svg>
          <h2 class="text-xl font-black uppercase text-neo-text mb-2">Fleet Deployed</h2>
          <p class="text-sm font-bold text-neo-text/70 flex items-center justify-center">Waiting for the enemy commander to finish positioning their ships<WaitingIndicator /></p>
        </div>

        <template v-else>
          <!-- Grid Area -->
          <div class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-2.5 sm:p-3 rounded-none flex flex-col items-center flex-shrink-0 w-full max-w-[336px] sm:w-auto sm:max-w-none">
            <h3 class="text-xs font-mono font-black tracking-widest text-neo-text/70 mb-2">POSITIONING GRID</h3>
            <div class="grid grid-cols-[20px_repeat(6,minmax(42px,1fr))] sm:grid-cols-[24px_repeat(6,40px)] gap-1 text-center font-mono text-[10px] sm:text-xs w-full">
              <div class="h-6 sm:h-7 flex items-center justify-center text-slate-600"></div>
              <div v-for="col in 6" :key="`h-col-${col}`" class="h-6 sm:h-7 flex items-center justify-center text-slate-500 font-bold">
                {{ String.fromCharCode(64 + col) }}
              </div>
              <template v-for="row in 6" :key="`row-${row}`">
                <div class="flex items-center justify-center text-slate-500 font-bold">
                  {{ row }}
                </div>
                <button
                  v-for="col in 6"
                  :key="`cell-${row-1}-${col-1}`"
                  type="button"
                  class="aspect-square min-h-[42px] sm:min-h-[40px] rounded border transition-all duration-150 cursor-pointer relative touch-manipulation"
                  :class="getPlacementCellClass(row-1, col-1)"
                  :aria-label="`Place at ${String.fromCharCode(64 + col)}${row}`"
                  @mouseover="onPlacementCellHover(row-1, col-1)"
                  @mouseleave="onPlacementCellLeave"
                  @click="onPlacementCellClick(row-1, col-1)"
                ></button>
              </template>
            </div>
          </div>

          <!-- Placement Controls Panel -->
          <div class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-3 sm:p-5 rounded-none w-full max-w-[336px] sm:max-w-sm flex flex-col">
            <h3 class="text-sm sm:text-md font-black tracking-wide mb-1.5 sm:mb-3 text-neo-accent hidden sm:block">TAC-COM FLEET SETUP</h3>
            <p class="text-[11px] sm:text-xs font-bold text-neo-text/70 mb-2.5 sm:mb-4">
              <span class="sm:hidden">Tap a grid cell to preview, tap again to place. Toggle orientation to rotate.</span>
              <span class="hidden sm:inline">Select a ship and click the grid to place it. Press spacebar or toggle orientation to rotate.</span>
            </p>

            <div class="flex items-center justify-between mb-2.5 sm:mb-3 bg-neo-bg p-1.5 sm:p-2 rounded-none border-2 border-black">
              <span class="text-xs font-black text-neo-text">Orientation</span>
              <button
                type="button"
                @click="toggleOrientation"
                class="bg-neo-accent text-white font-black py-1.5 px-3 rounded-none text-xs tracking-wider cursor-pointer border-2 border-black active:translate-x-[1px] active:translate-y-[1px] touch-target touch-manipulation"
              >
                {{ placementOrientation === 'H' ? 'HORIZONTAL' : 'VERTICAL' }}
              </button>
            </div>

            <!-- Ships Fleet List -->
            <div class="flex flex-row sm:flex-col gap-1.5 sm:gap-2 mb-2.5 sm:mb-3">
              <button
                v-for="(ship, idx) in fleet"
                :key="ship.name"
                type="button"
                @click="selectShip(idx)"
                :class="[
                  ship.placed ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-bold' : (selectedShipIndex === idx ? 'border-black bg-neo-secondary/30 text-neo-text font-black' : 'border-black bg-white dark:bg-neo-card-bg text-neo-text/75'),
                  selectedShipIndex === idx ? 'ring-2 ring-neo-accent' : '',
                  'flex flex-col sm:flex-row items-center justify-between p-2 rounded-none border-2 cursor-pointer [@media(hover:hover)]:hover:border-neo-accent transition-colors duration-100 flex-1 min-w-0 text-center sm:text-left touch-target touch-manipulation'
                ]"
              >
                <div class="flex flex-col sm:flex-row sm:items-center sm:space-x-2 min-w-0">
                  <span class="text-[11px] sm:text-xs font-black truncate">{{ ship.name }}</span>
                  <span class="text-[10px] font-mono bg-neo-bg px-1.5 py-0.5 border border-black text-neo-text mt-0.5 sm:mt-0">Size {{ ship.size }}</span>
                </div>
                <span v-if="ship.placed" class="text-emerald-600 dark:text-emerald-400 text-[10px] font-black uppercase mt-1 sm:mt-0 shrink-0">
                  Placed
                </span>
              </button>
            </div>

            <!-- Placement Action Buttons -->
            <div class="flex flex-wrap gap-2">
              <button
                v-if="fleet[selectedShipIndex]?.placed"
                type="button"
                @click="removeShip(selectedShipIndex)"
                class="flex-1 border-2 border-black bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-black py-2 rounded-none transition-colors duration-100 cursor-pointer touch-target touch-manipulation"
              >
                Clear Ship
              </button>
              <button type="button" @click="resetFleet" class="flex-1 border-2 border-black bg-white dark:bg-neo-card-bg hover:bg-neo-secondary/30 text-neo-text text-xs font-black py-2 rounded-none transition-colors duration-100 cursor-pointer shadow-[2px_2px_0px_0px_var(--color-neo-shadow)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none touch-target touch-manipulation">
                Reset All
              </button>
              <button
                type="button"
                @click="confirmFleet"
                :disabled="!isFleetReady"
                class="flex-1 bg-neo-accent text-white text-xs font-black py-2 rounded-none shadow-[2px_2px_0px_0px_var(--color-neo-shadow)] transition-colors duration-100 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 cursor-pointer border-2 border-black touch-target touch-manipulation"
              >
                Deploy Fleet
              </button>
            </div>
          </div>
        </template>
      </div>

      <!-- 2. PLAYING / BATTLE PHASE -->
      <div v-else-if="gameState.phase === 'playing' || gameState.phase === 'game-over'" class="flex flex-col items-center w-full">
        <!-- Mobile Tab Switcher -->
        <div class="flex md:hidden bg-white dark:bg-neo-card-bg p-1 rounded-none mb-3 space-x-1 w-full max-w-[320px] shadow-sm neo-border-2 flex-shrink-0">
          <button
            type="button"
            @click="switchMobileTab('target')"
            :class="activeMobileTab === 'target' ? 'bg-blue-600 text-white font-black shadow-sm' : 'text-neo-text/70 hover:text-neo-text font-bold'"
            class="flex-1 py-2 rounded-none text-xs transition-all duration-150 cursor-pointer text-center touch-target touch-manipulation"
          >
            Fire Control
          </button>
          <button
            type="button"
            @click="switchMobileTab('fleet')"
            :class="activeMobileTab === 'fleet' ? 'bg-blue-600 text-white font-black shadow-sm' : 'text-neo-text/70 hover:text-neo-text font-bold'"
            class="relative flex-1 py-2 rounded-none text-xs transition-all duration-150 cursor-pointer text-center touch-target touch-manipulation flex items-center justify-center gap-1.5"
          >
            <span>Defensive Radar</span>
            <span v-if="hasUnreadEnemyShot" class="w-2.5 h-2.5 rounded-full bg-rose-500 border border-black animate-ping" aria-label="New enemy shot"></span>
          </button>
        </div>

        <div class="flex flex-col md:flex-row items-center justify-center gap-4 sm:gap-6 w-full max-w-5xl p-1">
          <!-- TARGET BOARD (SHOTS GRID) -->
          <div
            v-show="activeMobileTab === 'target' || !isMobile"
            class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-2.5 sm:p-3 rounded-none flex flex-col items-center flex-shrink-0 w-full max-w-[336px] sm:w-auto sm:max-w-none"
          >
            <div class="flex items-center space-x-1.5 mb-2">
              <div class="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse border border-black"></div>
              <h3 class="text-xs font-mono font-black tracking-widest text-rose-500 dark:text-rose-400">FIRE CONTROL RADAR</h3>
            </div>

            <div class="grid grid-cols-[20px_repeat(6,minmax(42px,1fr))] sm:grid-cols-[24px_repeat(6,40px)] gap-1 text-center font-mono text-[10px] sm:text-xs w-full">
              <div class="h-6 sm:h-7 flex items-center justify-center text-slate-600"></div>
              <div v-for="col in 6" :key="`t-col-${col}`" class="h-6 sm:h-7 flex items-center justify-center text-slate-500 font-bold">
                {{ String.fromCharCode(64 + col) }}
              </div>
              <template v-for="row in 6" :key="`row-${row}`">
                <div class="flex items-center justify-center text-slate-500 font-bold">
                  {{ row }}
                </div>
                <button
                  v-for="col in 6"
                  :key="`cell-${row-1}-${col-1}`"
                  type="button"
                  class="aspect-square min-h-[42px] sm:min-h-[40px] rounded border transition-all duration-150 cursor-pointer relative flex items-center justify-center touch-manipulation"
                  :class="getTargetCellClass(row-1, col-1)"
                  :aria-label="`Fire at ${String.fromCharCode(64 + col)}${row}`"
                  @click="shootCell(row-1, col-1)"
                >
                  <!-- Shot Marker -->
                  <div v-if="hasShot(row-1, col-1)" class="w-2.5 h-2.5 rounded-full" :class="isHit(row-1, col-1) ? 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.4)]' : 'bg-gray-400'"></div>
                </button>
              </template>
            </div>
          </div>

          <!-- MY FLEET BOARD -->
          <div
            v-show="activeMobileTab === 'fleet' || !isMobile"
            class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-2.5 sm:p-3 rounded-none flex flex-col items-center flex-shrink-0 w-full max-w-[336px] sm:w-auto sm:max-w-none"
          >
            <div class="flex items-center space-x-1.5 mb-2">
              <div class="w-2.5 h-2.5 rounded-full bg-blue-500 border border-black"></div>
              <h3 class="text-xs font-mono font-black tracking-widest text-blue-500 dark:text-blue-400">DEFENSIVE RADAR</h3>
            </div>

            <div class="grid grid-cols-[20px_repeat(6,minmax(42px,1fr))] sm:grid-cols-[24px_repeat(6,40px)] gap-1 text-center font-mono text-[10px] sm:text-xs w-full">
              <div class="h-6 sm:h-7 flex items-center justify-center text-slate-600"></div>
              <div v-for="col in 6" :key="`f-col-${col}`" class="h-6 sm:h-7 flex items-center justify-center text-slate-500 font-bold">
                {{ String.fromCharCode(64 + col) }}
              </div>
              <template v-for="row in 6" :key="`row-${row}`">
                <div class="flex items-center justify-center text-slate-500 font-bold">
                  {{ row }}
                </div>
                <div
                  v-for="col in 6"
                  :key="`cell-${row-1}-${col-1}`"
                  class="aspect-square min-h-[42px] sm:min-h-[40px] rounded border transition-all duration-150 relative flex items-center justify-center"
                  :class="getMyFleetCellClass(row-1, col-1)"
                >
                  <!-- Enemy Shot Marker -->
                  <div v-if="hasEnemyShot(row-1, col-1)" class="w-2.5 h-2.5 rounded-full z-10" :class="isEnemyHit(row-1, col-1) ? 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.4)]' : 'bg-gray-400'"></div>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- GameOver Action Bar -->
    <div v-if="gameOver" class="w-full max-w-lg flex flex-col items-center justify-center py-2 flex-shrink-0 animate-slide-up">
      <button
        @click="newGame"
        :disabled="ready"
        class="bg-neo-accent text-white font-black py-2.5 px-6 rounded-none transition-all duration-100 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 cursor-pointer neo-btn uppercase tracking-wider touch-target touch-manipulation"
      >
        <span v-if="ready" class="flex items-center gap-1.5 justify-center">Waiting for opponent<WaitingIndicator /></span>
        <span v-else>Play Again</span>
      </button>
    </div>
  </div>
  <div v-else class="h-full flex flex-col items-center justify-center p-6 text-gray-600">
    <p class="text-lg font-medium">Invalid game state. Redirecting to lobby...</p>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, watch } from 'vue';
import { Socket } from 'socket.io-client';
import GameHeader from '../layout/GameHeader.vue';
import WaitingIndicator from '../ui/WaitingIndicator.vue';
import { useGame } from '../../composables/useGame.js';
import { useConfetti } from '../../composables/useConfetti.js';
import { useToast } from '../../composables/useToast.js';
import type { BattleshipGameState as GameState } from '../../types/shared.js';

export default defineComponent({
  name: 'Battleship',
  components: {
    GameHeader,
    WaitingIndicator,
  },
  emits: ['update-connection-status', 'update-player', 'update-room-key'],
  props: {
    socket: {
      type: Object as PropType<Socket | null>,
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
    connectionStatus: {
      type: String,
      required: true,
    },
    initialGameState: {
      type: Object as PropType<GameState>,
      required: true,
    },
  },
  setup(props) {
    const gameState = ref(props.initialGameState);

    const game = useGame({
      socket: props.socket,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => gameState.value?.phase === 'game-over',
      lobbyRoute: '/battleship/lobby',
      registerLifecycle: false,
    });

    const confetti = useConfetti();
    const { showToast } = useToast();

    watch(
      () => gameState.value?.winner,
      (winner) => {
        if (winner) {
          confetti.fire();
        }
      }
    );

    const handleGameState = (state: GameState) => {
      gameState.value = state;
      if (state.phase === 'placement') {
        game.ready.value = false;
      }
    };

    const handlePlayerReady = ({ player }: { player: number }) => {
      if (player === props.player) {
        game.ready.value = true;
      }
    };

    return {
      ...game,
      gameState,
      confetti,
      showToast,
      handleGameState,
      handlePlayerReady,
    };
  },
  data() {
    return {
      fleet: [
        { name: 'Cruiser', size: 3, coordinates: [] as [number, number][], placed: false },
        { name: 'Destroyer', size: 2, coordinates: [] as [number, number][], placed: false },
        { name: 'Patrol Boat', size: 2, coordinates: [] as [number, number][], placed: false },
      ],
      selectedShipIndex: 0,
      placementOrientation: 'H' as 'H' | 'V',
      hoverCoords: [] as [number, number][],
      previewAnchor: null as [number, number] | null,
      activeMobileTab: 'target' as 'target' | 'fleet',
      hasUnreadEnemyShot: false,
      isMobile: false,
    };
  },
  computed: {
    isValidGame(): boolean {
      return !!this.gameState && Array.isArray(this.gameState.players);
    },
    gameOver(): boolean {
      return this.gameState.phase === 'game-over';
    },
    hasPlaced(): boolean {
      if (!this.player) return false;
      return this.player === 1 ? this.gameState.p1Placed : this.gameState.p2Placed;
    },
    isFleetReady(): boolean {
      return this.fleet.every((s) => s.placed);
    },
  },
  watch: {
    initialGameState: {
      handler(newVal) {
        if (newVal) {
          this.gameState = newVal;
        }
      },
      deep: true,
      immediate: true,
    },
    'gameState.phase'(newPhase, oldPhase) {
      if (newPhase === 'placement' && oldPhase && oldPhase !== 'placement') {
        this.resetFleet();
      }
      if (newPhase === 'playing') {
        this.hasUnreadEnemyShot = false;
      }
    },
    'gameState.lastShotResult'(newShot) {
      if (newShot && newShot.player !== this.player && this.isMobile && this.activeMobileTab === 'target') {
        this.hasUnreadEnemyShot = true;
      }
    },
  },
  mounted() {
    this.checkMobile();
    window.addEventListener('resize', this.checkMobile);
    window.addEventListener('keydown', this.handleKeyDown);

    if (this.socket) {
      this.socket.on('game-state', this.handleGameState);
      this.socket.on('player-ready', this.handlePlayerReady);
    }
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.checkMobile);
    window.removeEventListener('keydown', this.handleKeyDown);
    if (this.socket) {
      if (!this.isLeavingDueToDisconnect && !this.router.isLeavingDueToDisconnect && this.roomKey) {
        this.socket.emit('leave-room', { roomKey: this.roomKey });
      }
      this.socket.off('game-state', this.handleGameState);
      this.socket.off('player-ready', this.handlePlayerReady);
    }
  },
  beforeRouteLeave(to: any, from: any, next: any) {
    if (to.path === '/offline') this.isLeavingDueToDisconnect = true;
    if (this.isLeavingDueToDisconnect || this.router.isLeavingDueToDisconnect) {
      next();
      return;
    }
    if (this.gameState && (this.gameState.phase === 'placement' || this.gameState.phase === 'playing') && this.gameState.players.length === 2) {
      const answer = window.confirm(
        'Are you sure you want to leave the ongoing game? This will disconnect you and end the game.'
      );
      if (answer) {
        next();
      } else {
        next(false);
      }
    } else {
      next();
    }
  },
  methods: {
    checkMobile() {
      this.isMobile = window.innerWidth < 768;
    },
    handleKeyDown(e: KeyboardEvent) {
      if (this.gameState.phase === 'placement' && e.code === 'Space') {
        e.preventDefault();
        this.placementOrientation = this.placementOrientation === 'H' ? 'V' : 'H';
        if (this.hoverCoords.length > 0) {
          const pivot = this.hoverCoords[0];
          this.onPlacementCellHover(pivot[0], pivot[1]);
        }
      }
    },
    isMyTurn(): boolean {
      return this.player === this.gameState.currentPlayer;
    },
    switchMobileTab(tab: 'target' | 'fleet') {
      this.activeMobileTab = tab;
      if (tab === 'fleet') {
        this.hasUnreadEnemyShot = false;
      }
    },
    toggleOrientation() {
      this.placementOrientation = this.placementOrientation === 'H' ? 'V' : 'H';
      if (this.previewAnchor) {
        const ship = this.fleet[this.selectedShipIndex];
        if (ship && !ship.placed) {
          this.hoverCoords = this.computeCoordinates(this.previewAnchor[0], this.previewAnchor[1], ship.size, this.placementOrientation);
        }
      }
    },
    selectShip(idx: number) {
      this.selectedShipIndex = idx;
      this.hoverCoords = [];
      this.previewAnchor = null;
    },
    removeShip(idx: number) {
      this.fleet[idx].placed = false;
      this.fleet[idx].coordinates = [];
      this.hoverCoords = [];
      this.previewAnchor = null;
    },
    resetFleet() {
      this.fleet.forEach((s) => {
        s.placed = false;
        s.coordinates = [];
      });
      this.selectedShipIndex = 0;
      this.hoverCoords = [];
      this.previewAnchor = null;
    },
    confirmFleet() {
      if (!this.isFleetReady || !this.socket) return;
      this.socket.emit('make-move', {
        roomKey: this.roomKey,
        action: 'place-ships',
        ships: this.fleet.map((s) => ({
          name: s.name,
          size: s.size,
          coordinates: s.coordinates,
        })),
      });
    },
    shootCell(row: number, col: number) {
      if (this.gameOver || !this.isMyTurn() || !this.socket) return;
      if (this.hasShot(row, col)) return;

      this.socket.emit('make-move', {
        roomKey: this.roomKey,
        action: 'shoot',
        row,
        col,
      });
    },
    computeCoordinates(r: number, c: number, size: number, orientation: 'H' | 'V'): [number, number][] {
      const coords: [number, number][] = [];
      for (let i = 0; i < size; i++) {
        if (orientation === 'H') {
          coords.push([r, c + i]);
        } else {
          coords.push([r + i, c]);
        }
      }
      return coords;
    },
    onPlacementCellHover(row: number, col: number) {
      if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) return;
      const ship = this.fleet[this.selectedShipIndex];
      if (!ship || ship.placed) return;
      this.hoverCoords = this.computeCoordinates(row, col, ship.size, this.placementOrientation);
    },
    onPlacementCellLeave() {
      if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) return;
      this.hoverCoords = [];
    },
    isValidPlacement(coords: [number, number][]): boolean {
      const size = this.fleet[this.selectedShipIndex]?.size || 0;
      if (coords.length !== size) return false;
      return coords.every(([r, c]) => {
        if (r < 0 || r > 5 || c < 0 || c > 5) return false;
        // check overlap with other placed ships
        return !this.fleet.some((s) =>
          s.placed && s.coordinates.some(([sr, sc]) => sr === r && sc === c)
        );
      });
    },
    onPlacementCellClick(row: number, col: number) {
      const ship = this.fleet[this.selectedShipIndex];
      if (!ship || ship.placed) return;

      const isCoarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
      const coords = this.computeCoordinates(row, col, ship.size, this.placementOrientation);

      if (isCoarse) {
        const sameAnchor = this.previewAnchor && this.previewAnchor[0] === row && this.previewAnchor[1] === col;
        if (!sameAnchor) {
          this.previewAnchor = [row, col];
          this.hoverCoords = coords;
          if (!this.isValidPlacement(coords)) {
            this.showToast('Does not fit here — rotate or pick another cell.', 'warning', 2000);
          }
          return;
        }
      }

      if (this.isValidPlacement(coords)) {
        ship.coordinates = coords;
        ship.placed = true;
        this.hoverCoords = [];
        this.previewAnchor = null;
        // Auto select next unplaced ship
        const nextIdx = this.fleet.findIndex((s) => !s.placed);
        if (nextIdx !== -1) {
          this.selectedShipIndex = nextIdx;
        }
      } else {
        this.hoverCoords = [];
        this.previewAnchor = null;
        this.showToast('Cannot place ship there — out of bounds or overlapping.', 'warning', 2000);
      }
    },
    getPlacementCellClass(row: number, col: number): string {
      const isHovered = this.hoverCoords.some(([r, c]) => r === row && c === col);
      const isOccupied = this.fleet.some((s) =>
        s.placed && s.coordinates.some(([sr, sc]) => sr === row && sc === col)
      );

      if (isOccupied) {
        return 'bg-blue-500 dark:bg-blue-600 neo-border-2';
      }

      if (isHovered) {
        const isValid = this.isValidPlacement(this.hoverCoords);
        return isValid
          ? 'bg-emerald-500/30 border-2 border-emerald-500'
          : 'bg-rose-500/30 border-2 border-rose-500';
      }

      return 'bg-white dark:bg-neo-card-bg border border-neo-border/20 [@media(hover:hover)]:hover:border-neo-border/50 [@media(hover:hover)]:hover:bg-neo-secondary/20 active:bg-neo-secondary/30';
    },
    // PLAY PHASE METHODS
    hasShot(row: number, col: number): boolean {
      const shots = this.player === 1 ? this.gameState.p1Shots : this.gameState.p2Shots;
      return shots?.some(([r, c]) => r === row && c === col) || false;
    },
    isHit(row: number, col: number): boolean {
      const opponentShips = this.player === 1 ? this.gameState.p2Ships : this.gameState.p1Ships;
      return opponentShips?.some((s) =>
        s.coordinates.some(([sr, sc]) => sr === row && sc === col)
      ) || false;
    },
    hasEnemyShot(row: number, col: number): boolean {
      const shots = this.player === 1 ? this.gameState.p2Shots : this.gameState.p1Shots;
      return shots?.some(([r, c]) => r === row && c === col) || false;
    },
    isEnemyHit(row: number, col: number): boolean {
      const ownShips = this.player === 1 ? this.gameState.p1Ships : this.gameState.p2Ships;
      return ownShips?.some((s) =>
        s.coordinates.some(([sr, sc]) => sr === row && sc === col)
      ) || false;
    },
    getTargetCellClass(row: number, col: number): string {
      const shot = this.hasShot(row, col);
      if (shot) {
        const base = this.isHit(row, col)
          ? 'bg-rose-500 dark:bg-rose-600 neo-border-2'
          : 'bg-slate-200 dark:bg-slate-800 neo-border-2';
        const lastHit = this.gameState.lastShotResult?.row === row && this.gameState.lastShotResult?.col === col;
        return base + (lastHit ? ' ring-4 ring-yellow-400 dark:ring-yellow-300 ring-offset-2 dark:ring-offset-neo-card-bg z-10' : '');
      }

      // If game is over, reveal opponent's unhit ships
      if (this.gameOver) {
        const opponentShips = this.player === 1 ? this.gameState.p2Ships : this.gameState.p1Ships;
        const isShip = opponentShips?.some((s) =>
          s.coordinates.some(([sr, sc]) => sr === row && sc === col)
        );
        if (isShip) {
          return 'bg-rose-500/20 border-2 border-rose-500 border-dashed';
        }
      }

      if (this.isMyTurn() && !this.gameOver) {
        return 'bg-white dark:bg-neo-card-bg border-2 border-neo-border/20 [@media(hover:hover)]:hover:bg-neo-secondary/30 [@media(hover:hover)]:hover:border-neo-border active:bg-neo-secondary/40';
      }
      return 'bg-white dark:bg-neo-card-bg border-2 border-neo-border/10 cursor-not-allowed';
    },
    getMyFleetCellClass(row: number, col: number): string {
      const ownShips = this.player === 1 ? this.gameState.p1Ships : this.gameState.p2Ships;
      const isShip = ownShips?.some((s) =>
        s.coordinates.some(([sr, sc]) => sr === row && sc === col)
      );
      const enemyShot = this.hasEnemyShot(row, col);
      const lastHit = this.gameState.lastShotResult?.row === row && this.gameState.lastShotResult?.col === col;
      const ring = lastHit ? ' ring-4 ring-yellow-400 dark:ring-yellow-300 ring-offset-2 dark:ring-offset-neo-card-bg z-10' : '';

      if (isShip) {
        const base = enemyShot
          ? 'bg-rose-500 dark:bg-rose-600 neo-border-2 animate-pulse'
          : 'bg-blue-500 dark:bg-blue-600 neo-border-2';
        return base + ring;
      }

      if (enemyShot) {
        return 'bg-slate-200 dark:bg-slate-800 border-2 border-neo-border' + ring;
      }

      return 'bg-white dark:bg-neo-card-bg border-2 border-neo-border/20';
    },
  },
});
</script>
