<template>
  <div
    v-if="isValidGame"
    class="shrink-0 flex flex-col items-center justify-start w-full min-h-full px-2 pt-2 sm:px-4 sm:pt-3 pb-[calc(5rem+var(--safe-area-bottom))] sm:pb-[calc(3rem+var(--safe-area-bottom))] select-none text-neo-text bg-transparent"
  >
    <!-- Tactical Command Header -->
    <GameHeader
      title="Battleship"
      :connection-status="connectionStatus"
      :current-player="gameState.phase === 'placement' ? 0 : gameState.currentPlayer"
      :player="player"
      :game-over="gameOver"
      :winner="gameState.winner"
      :status-text="headerStatusText"
      :game-state="gameState"
      :socket="socket"
      :room-key="roomKey"
    >
      <template #player-badge="{ seat }">
        <span
          v-if="gameState.phase === 'placement'"
          class="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 border border-black shrink-0"
          :class="isSeatPlaced(seat) ? 'bg-emerald-300 text-black' : 'bg-neo-bg text-neo-text/75'"
        >
          {{ isSeatPlaced(seat) ? 'READY' : 'PLACING' }}
        </span>
        <span
          v-else
          class="text-[10px] font-mono font-black uppercase tracking-wider px-1.5 py-0.5 border border-black shrink-0"
          :class="seat === 1 ? 'bg-blue-200 text-black' : 'bg-rose-200 text-black'"
          :aria-label="`Player ${seat} ships remaining`"
        >
          {{ getRemainingShipCount(seat) }}/3
        </span>
      </template>
    </GameHeader>

    <!-- Salvo / Shot Caption Strip -->
    <div
      v-if="gameState.phase !== 'placement'"
      class="w-full max-w-2xl mt-1 mb-2 flex-shrink-0 text-center"
      role="status"
      aria-live="polite"
    >
      <div
        v-if="latestShotCaption"
        class="inline-flex flex-wrap items-center justify-center gap-1.5 bg-white dark:bg-neo-card-bg text-neo-text neo-border-2 px-3 py-1.5 text-xs font-mono shadow-[2px_2px_0px_0px_var(--color-neo-shadow)] rounded-none"
      >
        <span
          class="px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider border border-black"
          :class="latestShotCaption.isOutgoing ? 'bg-blue-200 text-black' : 'bg-amber-200 text-black'"
        >
          {{ latestShotCaption.isOutgoing ? 'OUTGOING' : 'INCOMING' }}
        </span>
        <span class="font-bold">{{ latestShotCaption.actor }}</span>
        <span class="text-neo-text/65">fired at</span>
        <span class="font-black px-1 bg-neo-bg border border-black">{{ latestShotCaption.coord }}</span>
        <span
          class="font-black uppercase"
          :class="latestShotCaption.sunkShipName ? 'text-red-700 dark:text-red-400' : (latestShotCaption.hit ? 'text-rose-600 dark:text-rose-400' : 'text-neo-text/70')"
        >
          {{ latestShotCaption.symbol }} {{ latestShotCaption.outcome }}
        </span>
      </div>
      <div
        v-else
        class="inline-block bg-white dark:bg-neo-card-bg text-neo-text/75 neo-border-2 px-3 py-1.5 text-xs font-mono rounded-none"
      >
        {{ isMyTurn() ? 'Select a coordinate on the Target Grid to fire.' : 'Standing by for incoming enemy fire...' }}
      </div>
    </div>

    <!-- MAIN INTERFACE -->
    <div class="flex flex-col items-center justify-start py-2 w-full">
      <!-- 1. FLEET PLACEMENT PHASE -->
      <div
        v-if="gameState.phase === 'placement'"
        class="flex flex-col md:flex-row items-center md:items-start justify-center gap-4 sm:gap-6 w-full max-w-4xl p-1"
      >
        <!-- Waiting view after own fleet is deployed -->
        <template v-if="hasPlaced">
          <div class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-3 rounded-none flex flex-col items-center w-full max-w-[348px] sm:w-auto">
            <h2 class="text-xs font-mono font-black tracking-widest text-blue-600 dark:text-blue-400 mb-2 uppercase">
              Your Deployed Fleet
            </h2>
            <div class="grid grid-cols-[20px_repeat(6,minmax(44px,1fr))] sm:grid-cols-[24px_repeat(6,44px)] gap-1 text-center font-mono text-xs w-full">
              <div class="h-6 flex items-center justify-center"></div>
              <div v-for="col in 6" :key="`d-col-${col}`" class="h-6 flex items-center justify-center text-neo-text/70 font-black">
                {{ colLabel(col - 1) }}
              </div>
              <template v-for="row in 6" :key="`d-row-${row}`">
                <div class="flex items-center justify-center text-neo-text/70 font-black">
                  {{ row }}
                </div>
                <div
                  v-for="col in 6"
                  :key="`d-cell-${row - 1}-${col - 1}`"
                  class="aspect-square min-h-[44px] rounded-none border-2 flex items-center justify-center font-mono text-xs font-black"
                  :class="getOwnDeployedShip(row - 1, col - 1) ? 'bg-blue-600 text-white border-black' : 'bg-neo-bg/40 border-neo-border/20'"
                >
                  <span v-if="getOwnDeployedShip(row - 1, col - 1)">{{ shipInitial(getOwnDeployedShip(row - 1, col - 1)!.name) }}</span>
                </div>
              </template>
            </div>
          </div>

          <div class="flex flex-col items-center justify-center p-6 bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm max-w-sm w-full text-center rounded-none">
            <svg class="w-12 h-12 text-emerald-600 dark:text-emerald-400 mb-3 motion-safe:animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
            <h2 class="text-lg font-black uppercase text-neo-text mb-1.5">Fleet Deployed</h2>
            <p class="text-xs sm:text-sm font-bold text-neo-text/75 flex items-center justify-center gap-1">
              <span>Waiting for opponent to deploy</span>
              <WaitingIndicator />
            </p>
            <p class="text-[11px] font-mono text-neo-text/60 mt-3">
              Firing unlocks automatically once both fleets are locked in.
            </p>
          </div>
        </template>

        <!-- Interactive Placement Grid + Controls -->
        <template v-else>
          <!-- Grid Area -->
          <div class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-2.5 sm:p-3.5 rounded-none flex flex-col items-center flex-shrink-0 w-full max-w-[348px] sm:w-auto">
            <div class="w-full flex items-center justify-between mb-2 px-0.5">
              <h2 class="text-xs font-mono font-black tracking-widest text-neo-text/80 uppercase">6×6 Positioning Grid</h2>
              <span class="text-[11px] font-mono font-black px-1.5 py-0.5 bg-neo-bg border border-black">
                {{ placedCount }}/3 placed
              </span>
            </div>

            <div class="grid grid-cols-[20px_repeat(6,minmax(44px,1fr))] sm:grid-cols-[24px_repeat(6,44px)] gap-1 text-center font-mono text-xs w-full">
              <div class="h-6 flex items-center justify-center"></div>
              <div v-for="col in 6" :key="`h-col-${col}`" class="h-6 flex items-center justify-center text-neo-text/70 font-black">
                {{ colLabel(col - 1) }}
              </div>
              <template v-for="row in 6" :key="`row-${row}`">
                <div class="flex items-center justify-center text-neo-text/70 font-black">
                  {{ row }}
                </div>
                <button
                  v-for="col in 6"
                  :key="`cell-${row - 1}-${col - 1}`"
                  type="button"
                  class="aspect-square min-h-[44px] rounded-none border-2 transition-colors duration-100 cursor-pointer relative flex items-center justify-center font-mono text-xs font-black touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neo-accent"
                  :class="getPlacementCellClass(row - 1, col - 1)"
                  :aria-label="getPlacementCellAriaLabel(row - 1, col - 1)"
                  @mouseover="onPlacementCellHover(row - 1, col - 1)"
                  @mouseleave="onPlacementCellLeave"
                  @focus="onPlacementCellFocus(row - 1, col - 1)"
                  @click="onPlacementCellClick(row - 1, col - 1)"
                >
                  <span v-if="isPreviewCell(row - 1, col - 1) && !previewValidation.valid" aria-hidden="true" class="text-rose-700 dark:text-rose-200 font-black">!</span>
                  <span v-else-if="isPreviewCell(row - 1, col - 1)" aria-hidden="true" class="text-emerald-800 dark:text-emerald-200 font-black">
                    {{ shipInitial(selectedShip.name) }}
                  </span>
                  <span v-else-if="getPlacedShipAt(row - 1, col - 1)" aria-hidden="true">
                    {{ shipInitial(getPlacedShipAt(row - 1, col - 1)!.name) }}
                  </span>
                </button>
              </template>
            </div>
          </div>

          <!-- Placement Controls Panel -->
          <div class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-3 sm:p-4 rounded-none w-full max-w-[348px] sm:max-w-sm flex flex-col gap-3">
            <div class="flex items-center justify-between bg-neo-bg p-2 border-2 border-black">
              <div class="flex flex-col">
                <span class="text-xs font-black uppercase tracking-wide text-neo-text">Orientation</span>
                <span class="text-[10px] font-mono text-neo-text/65 hidden sm:inline">Press Space to rotate</span>
              </div>
              <button
                type="button"
                @click="toggleOrientation"
                class="bg-neo-accent text-white font-black py-2 px-3 min-h-11 rounded-none text-xs tracking-wider cursor-pointer border-2 border-black active:translate-x-[1px] active:translate-y-[1px] touch-manipulation uppercase"
                :aria-label="`Rotate ship orientation, currently ${placementOrientation === 'H' ? 'horizontal' : 'vertical'}`"
              >
                {{ placementOrientation === 'H' ? 'Horizontal →' : 'Vertical ↓' }}
              </button>
            </div>

            <!-- Live Placement Explanation Box -->
            <div
              role="status"
              aria-live="polite"
              class="p-2.5 border-2 text-xs font-bold leading-snug"
              :class="placementStatusBoxClass"
            >
              {{ placementFeedbackMessage }}
            </div>

            <!-- Three-Ship Checklist -->
            <div class="flex flex-col gap-1.5" role="radiogroup" aria-label="Fleet checklist">
              <button
                v-for="(ship, idx) in fleet"
                :key="ship.name"
                type="button"
                role="radio"
                :aria-checked="selectedShipIndex === idx"
                @click="selectShip(idx)"
                :class="[
                  selectedShipIndex === idx
                    ? 'border-black bg-neo-secondary/35 ring-2 ring-neo-accent text-neo-text'
                    : (ship.placed ? 'border-emerald-600 bg-emerald-500/10 text-neo-text' : 'border-black bg-white dark:bg-neo-card-bg text-neo-text/80'),
                  'flex items-center justify-between gap-2 px-2.5 py-2 min-h-11 rounded-none border-2 cursor-pointer transition-colors duration-100 text-left touch-manipulation'
                ]"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <span
                    class="w-5 h-5 flex items-center justify-center text-[11px] font-mono font-black border border-black shrink-0"
                    :class="ship.placed ? 'bg-emerald-500 text-white' : 'bg-neo-bg text-neo-text'"
                    aria-hidden="true"
                  >
                    {{ ship.placed ? '✓' : shipInitial(ship.name) }}
                  </span>
                  <div class="min-w-0">
                    <div class="text-xs font-black truncate">{{ ship.name }}</div>
                    <div class="flex items-center gap-1 mt-0.5">
                      <span
                        v-for="seg in ship.size"
                        :key="seg"
                        class="w-3 h-1.5 border border-black inline-block"
                        :class="ship.placed ? 'bg-blue-600' : 'bg-neo-text/30'"
                      ></span>
                      <span class="text-[10px] font-mono text-neo-text/70 ml-1">{{ ship.size }} cells</span>
                    </div>
                  </div>
                </div>
                <span class="text-[10px] font-mono font-black uppercase shrink-0">
                  <template v-if="ship.placed">
                    {{ formatShipRange(ship.coordinates) }}
                  </template>
                  <template v-else-if="selectedShipIndex === idx">
                    Placing
                  </template>
                  <template v-else>
                    Unplaced
                  </template>
                </span>
              </button>
            </div>

            <!-- Placement Action Buttons -->
            <div class="flex flex-wrap gap-2">
              <button
                v-if="selectedShip?.placed"
                type="button"
                @click="removeShip(selectedShipIndex)"
                class="flex-1 min-h-11 border-2 border-black bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-black px-3 py-2 rounded-none transition-colors duration-100 cursor-pointer touch-manipulation uppercase"
              >
                Clear Ship
              </button>
              <button
                type="button"
                @click="resetFleet"
                :disabled="placedCount === 0"
                class="flex-1 min-h-11 border-2 border-black bg-white dark:bg-neo-card-bg hover:bg-neo-secondary/30 text-neo-text text-xs font-black px-3 py-2 rounded-none transition-colors duration-100 cursor-pointer shadow-[2px_2px_0px_0px_var(--color-neo-shadow)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none touch-manipulation uppercase"
              >
                Reset All
              </button>
              <button
                type="button"
                @click="confirmFleet"
                :disabled="!isFleetReady"
                class="w-full min-h-11 bg-neo-accent text-white text-xs font-black px-4 py-2.5 rounded-none shadow-[2px_2px_0px_0px_var(--color-neo-shadow)] transition-colors duration-100 disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none cursor-pointer border-2 border-black touch-manipulation uppercase tracking-wider"
              >
                Deploy Fleet
              </button>
            </div>
          </div>
        </template>
      </div>

      <!-- 2. PLAYING / GAME-OVER PHASE -->
      <div
        v-else-if="gameState.phase === 'playing' || gameState.phase === 'game-over'"
        class="flex flex-col items-center w-full gap-3 mb-4"
      >
        <!-- Compact Symbol Key (color-independent) -->
        <div class="flex flex-wrap items-center justify-center gap-3 text-[11px] font-mono font-bold text-neo-text/80 px-2">
          <span class="inline-flex items-center gap-1">
            <span class="w-4 h-4 inline-flex items-center justify-center bg-slate-200 dark:bg-slate-700 border border-black text-slate-700 dark:text-slate-200 text-[10px]">○</span>
            Miss
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="w-4 h-4 inline-flex items-center justify-center bg-rose-600 border border-black text-white text-[10px]">✕</span>
            Hit
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="w-4 h-4 inline-flex items-center justify-center bg-red-900 border border-black text-amber-300 text-[10px]">◆</span>
            Sunk
          </span>
        </div>

        <!-- Mobile Grid Tab Switcher (< md shows one grid at a time) -->
        <div
          role="tablist"
          aria-label="Battleship grids"
          class="flex md:hidden bg-white dark:bg-neo-card-bg p-1 gap-1 w-full max-w-[348px] neo-border-2 shadow-[2px_2px_0px_0px_var(--color-neo-shadow)]"
        >
          <button
            type="button"
            role="tab"
            :aria-selected="activeMobileTab === 'target'"
            @click="switchMobileTab('target')"
            class="flex-1 min-h-11 px-2 py-2 text-xs font-black uppercase tracking-wide transition-colors duration-100 cursor-pointer touch-manipulation border-2"
            :class="activeMobileTab === 'target' ? 'bg-rose-600 text-white border-black' : 'bg-transparent text-neo-text/75 border-transparent hover:text-neo-text'"
          >
            Target Grid ({{ getRemainingShipCount(opponentPlayerNum) }}/3)
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="activeMobileTab === 'fleet'"
            @click="switchMobileTab('fleet')"
            class="relative flex-1 min-h-11 px-2 py-2 text-xs font-black uppercase tracking-wide transition-colors duration-100 cursor-pointer touch-manipulation border-2 flex items-center justify-center gap-1.5"
            :class="activeMobileTab === 'fleet' ? 'bg-blue-600 text-white border-black' : 'bg-transparent text-neo-text/75 border-transparent hover:text-neo-text'"
          >
            <span>Your Fleet ({{ getRemainingShipCount(player) }}/3)</span>
            <span
              v-if="hasUnreadEnemyShot"
              class="w-2.5 h-2.5 rounded-full bg-amber-300 border border-black shrink-0"
              aria-label="New incoming shot"
            ></span>
          </button>
        </div>

        <!-- Boards: Tabbed single grid on < md, side-by-side on md+ -->
        <div class="flex flex-col md:flex-row items-center md:items-start justify-center gap-4 sm:gap-6 w-full max-w-4xl px-1">
          <!-- TARGET GRID (OUTGOING SHOTS) -->
          <section
            aria-label="Target Grid"
            :class="activeMobileTab === 'target' ? 'flex' : 'hidden md:flex'"
            class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-2.5 sm:p-3.5 rounded-none flex-col items-center flex-shrink-0 w-full max-w-[348px] sm:w-auto"
          >
            <div class="w-full flex items-center justify-between gap-2 mb-1">
              <h2 class="text-xs font-mono font-black tracking-widest text-rose-600 dark:text-rose-400 uppercase">
                Target Grid
              </h2>
              <span class="text-[11px] font-mono font-black px-1.5 py-0.5 bg-neo-bg border border-black">
                Enemy: {{ getRemainingShipCount(opponentPlayerNum) }}/3 afloat
              </span>
            </div>
            <p class="w-full text-[11px] font-mono text-neo-text/70 mb-2 text-left">
              <template v-if="lastOutgoingShot">
                Last outgoing: <strong class="text-neo-text">{{ lastOutgoingShot.coord }}</strong> — {{ lastOutgoingShot.symbol }} {{ lastOutgoingShot.label }}
              </template>
              <template v-else>
                Outgoing shots: none yet
              </template>
            </p>

            <div class="grid grid-cols-[20px_repeat(6,minmax(44px,1fr))] sm:grid-cols-[24px_repeat(6,44px)] gap-1 text-center font-mono text-xs w-full">
              <div class="h-6 flex items-center justify-center"></div>
              <div v-for="col in 6" :key="`t-col-${col}`" class="h-6 flex items-center justify-center text-neo-text/70 font-black">
                {{ colLabel(col - 1) }}
              </div>
              <template v-for="row in 6" :key="`t-row-${row}`">
                <div class="flex items-center justify-center text-neo-text/70 font-black">
                  {{ row }}
                </div>
                <button
                  v-for="col in 6"
                  :key="`t-cell-${row - 1}-${col - 1}`"
                  type="button"
                  class="aspect-square min-h-[44px] rounded-none border-2 transition-colors duration-100 relative flex items-center justify-center touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-neo-accent"
                  :class="getTargetCellClass(row - 1, col - 1)"
                  :disabled="gameOver || !isMyTurn() || hasShot(row - 1, col - 1)"
                  :aria-label="getTargetCellAriaLabel(row - 1, col - 1)"
                  @click="shootCell(row - 1, col - 1)"
                >
                  <!-- Sunk Symbol -->
                  <svg v-if="isTargetSunk(row - 1, col - 1)" class="w-5 h-5 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                    <polygon points="12,2 22,12 12,22 2,12" fill="currentColor" fill-opacity="0.22" />
                    <path stroke-linecap="round" d="M8.5 8.5l7 7M15.5 8.5l-7 7" />
                  </svg>
                  <!-- Hit Symbol -->
                  <svg v-else-if="hasShot(row - 1, col - 1) && isHit(row - 1, col - 1)" class="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
                    <path stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
                  </svg>
                  <!-- Miss Symbol -->
                  <svg v-else-if="hasShot(row - 1, col - 1)" class="w-4 h-4 text-slate-600 dark:text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" aria-hidden="true">
                    <circle cx="12" cy="12" r="6" />
                  </svg>
                  <!-- Revealed Unhit Ship on Game Over -->
                  <span v-else-if="gameOver && getOpponentShipAt(row - 1, col - 1)" class="text-xs font-black text-rose-700 dark:text-rose-300" aria-hidden="true">
                    {{ shipInitial(getOpponentShipAt(row - 1, col - 1)!.name) }}
                  </span>
                </button>
              </template>
            </div>
          </section>

          <!-- HOME GRID (YOUR FLEET & INCOMING SHOTS) -->
          <section
            aria-label="Your Fleet"
            :class="activeMobileTab === 'fleet' ? 'flex' : 'hidden md:flex'"
            class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm sm:neo-shadow p-2.5 sm:p-3.5 rounded-none flex-col items-center flex-shrink-0 w-full max-w-[348px] sm:w-auto"
          >
            <div class="w-full flex items-center justify-between gap-2 mb-1">
              <h2 class="text-xs font-mono font-black tracking-widest text-blue-600 dark:text-blue-400 uppercase">
                Your Fleet
              </h2>
              <span class="text-[11px] font-mono font-black px-1.5 py-0.5 bg-neo-bg border border-black">
                Yours: {{ getRemainingShipCount(player) }}/3 afloat
              </span>
            </div>
            <p class="w-full text-[11px] font-mono text-neo-text/70 mb-2 text-left">
              <template v-if="lastIncomingShot">
                Last incoming: <strong class="text-neo-text">{{ lastIncomingShot.coord }}</strong> — {{ lastIncomingShot.symbol }} {{ lastIncomingShot.label }}
              </template>
              <template v-else>
                Incoming shots: none yet
              </template>
            </p>

            <div class="grid grid-cols-[20px_repeat(6,minmax(44px,1fr))] sm:grid-cols-[24px_repeat(6,44px)] gap-1 text-center font-mono text-xs w-full">
              <div class="h-6 flex items-center justify-center"></div>
              <div v-for="col in 6" :key="`f-col-${col}`" class="h-6 flex items-center justify-center text-neo-text/70 font-black">
                {{ colLabel(col - 1) }}
              </div>
              <template v-for="row in 6" :key="`f-row-${row}`">
                <div class="flex items-center justify-center text-neo-text/70 font-black">
                  {{ row }}
                </div>
                <div
                  v-for="col in 6"
                  :key="`f-cell-${row - 1}-${col - 1}`"
                  class="aspect-square min-h-[44px] rounded-none border-2 transition-colors duration-100 relative flex items-center justify-center font-mono text-xs font-black"
                  :class="getMyFleetCellClass(row - 1, col - 1)"
                  :aria-label="getHomeCellAriaLabel(row - 1, col - 1)"
                >
                  <!-- Sunk own ship -->
                  <svg v-if="isHomeSunk(row - 1, col - 1)" class="w-5 h-5 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                    <polygon points="12,2 22,12 12,22 2,12" fill="currentColor" fill-opacity="0.22" />
                    <path stroke-linecap="round" d="M8.5 8.5l7 7M15.5 8.5l-7 7" />
                  </svg>
                  <!-- Hit own ship -->
                  <svg v-else-if="hasEnemyShot(row - 1, col - 1) && isEnemyHit(row - 1, col - 1)" class="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
                    <path stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
                  </svg>
                  <!-- Incoming miss -->
                  <svg v-else-if="hasEnemyShot(row - 1, col - 1)" class="w-4 h-4 text-slate-600 dark:text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" aria-hidden="true">
                    <circle cx="12" cy="12" r="6" />
                  </svg>
                  <!-- Intact own ship initial -->
                  <span v-else-if="getOwnDeployedShip(row - 1, col - 1)" class="text-white" aria-hidden="true">
                    {{ shipInitial(getOwnDeployedShip(row - 1, col - 1)!.name) }}
                  </span>
                </div>
              </template>
            </div>
          </section>
        </div>
      </div>
    </div>

    <!-- GameOver Action Bar -->
    <div v-if="gameOver" class="w-full max-w-lg flex flex-col items-center justify-center mt-2 mb-4 py-2 flex-shrink-0 motion-safe:animate-slide-up">
      <button
        id="play-again-btn"
        type="button"
        @click="newGame"
        :disabled="ready"
        class="bg-neo-accent text-white font-black py-2.5 px-6 min-h-11 rounded-none transition-all duration-100 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 cursor-pointer neo-btn uppercase tracking-wider touch-manipulation"
      >
        <span v-if="ready" class="flex items-center gap-1.5 justify-center">Waiting for opponent<WaitingIndicator /></span>
        <span v-else>Play Again</span>
      </button>
    </div>
  </div>
  <div v-else class="h-full flex flex-col items-center justify-center p-6 text-neo-text/70">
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
import type { BattleshipGameState as GameState, Ship } from '../../types/shared.js';

interface DraftShip {
  name: string;
  size: number;
  coordinates: [number, number][];
  placed: boolean;
}

interface PlacementValidation {
  valid: boolean;
  reason: 'ok' | 'oob-right' | 'oob-bottom' | 'overlap';
  overlapShip?: string;
  overlapCoord?: string;
}

const createInitialDraftFleet = (): DraftShip[] => [
  { name: 'Cruiser', size: 3, coordinates: [], placed: false },
  { name: 'Destroyer', size: 2, coordinates: [], placed: false },
  { name: 'Patrol Boat', size: 2, coordinates: [], placed: false },
];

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
    const gameState = ref<GameState>(props.initialGameState);

    const game = useGame({
      socket: props.socket,
      player: props.player,
      roomKey: props.roomKey,
      gameState,
      gameOver: () => gameState.value?.phase === 'game-over',
      lobbyRoute: '/battleship/lobby',
      onGameState: (state: GameState, { setReady, setOtherReady }) => {
        gameState.value = state;
        if (state.phase === 'placement') {
          setReady(false);
          setOtherReady(false);
        }
      },
      onPlayerReady: (data: { player?: number } | number, { setReady, setOtherReady }) => {
        const readyPlayer = typeof data === 'number' ? data : data?.player;
        const me = gameState.value?.players?.find((p) => p.id === props.socket?.id);
        const mySeat = me ? me.player : props.player;
        if (readyPlayer === mySeat) {
          setReady(true);
        } else if (readyPlayer) {
          setOtherReady(true);
        }
      },
    });

    const confetti = useConfetti();

    watch(
      () => gameState.value?.winner,
      (winner) => {
        if (winner) {
          confetti.fire();
        }
      }
    );

    return {
      ...game,
      gameState,
      confetti,
    };
  },
  data() {
    return {
      fleet: createInitialDraftFleet(),
      selectedShipIndex: 0,
      placementOrientation: 'H' as 'H' | 'V',
      previewAnchor: null as [number, number] | null,
      lockedErrorAnchor: null as [number, number] | null,
      activeMobileTab: 'target' as 'target' | 'fleet',
      hasUnreadEnemyShot: false,
    };
  },
  computed: {
    isValidGame(): boolean {
      return !!this.gameState && Array.isArray(this.gameState.players);
    },
    gameOver(): boolean {
      return this.gameState.phase === 'game-over';
    },
    opponentPlayerNum(): number {
      return this.player === 1 ? 2 : 1;
    },
    hasPlaced(): boolean {
      if (!this.player) return false;
      return this.player === 1 ? this.gameState.p1Placed : this.gameState.p2Placed;
    },
    selectedShip(): DraftShip {
      return this.fleet[this.selectedShipIndex] || this.fleet[0];
    },
    placedCount(): number {
      return this.fleet.filter((s) => s.placed).length;
    },
    isFleetReady(): boolean {
      return this.fleet.every((s) => s.placed);
    },
    headerStatusText(): string {
      if (this.gameState.phase === 'placement') {
        return this.hasPlaced ? 'Waiting for Opponent to Deploy' : 'Position Your Fleet';
      }
      return '';
    },
    activePreviewAnchor(): [number, number] | null {
      return this.previewAnchor ?? this.lockedErrorAnchor;
    },
    previewCoords(): [number, number][] {
      if (!this.activePreviewAnchor || !this.selectedShip) return [];
      return this.computeCoordinates(
        this.activePreviewAnchor[0],
        this.activePreviewAnchor[1],
        this.selectedShip.size,
        this.placementOrientation
      );
    },
    previewValidation(): PlacementValidation {
      if (this.previewCoords.length === 0) {
        return { valid: true, reason: 'ok' };
      }
      return this.evaluatePlacement(this.previewCoords, this.selectedShipIndex);
    },
    placementStatusBoxClass(): string {
      if (this.previewCoords.length > 0 && !this.previewValidation.valid) {
        return 'border-rose-600 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200';
      }
      if (this.isFleetReady && this.previewCoords.length === 0) {
        return 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200';
      }
      return 'border-black bg-neo-bg text-neo-text';
    },
    placementFeedbackMessage(): string {
      const ship = this.selectedShip;
      const orientationWord = this.placementOrientation === 'H' ? 'Horizontal' : 'Vertical';

      if (this.previewCoords.length > 0 && this.activePreviewAnchor) {
        const anchorCoord = this.formatCoord(this.activePreviewAnchor[0], this.activePreviewAnchor[1]);
        if (!this.previewValidation.valid) {
          if (this.previewValidation.reason === 'oob-right') {
            return `${ship.name} (size ${ship.size}) extends past the right edge from ${anchorCoord}. Rotate to Vertical or pick a column further left.`;
          }
          if (this.previewValidation.reason === 'oob-bottom') {
            return `${ship.name} (size ${ship.size}) extends past the bottom edge from ${anchorCoord}. Rotate to Horizontal or pick a row higher up.`;
          }
          if (this.previewValidation.reason === 'overlap') {
            return `Overlaps ${this.previewValidation.overlapShip} at ${this.previewValidation.overlapCoord}. Pick another square or select ${this.previewValidation.overlapShip} to reposition it.`;
          }
        }
        const range = this.formatShipRange(this.previewCoords);
        if (this.isCoarsePointer()) {
          return `${ship.name} fits at ${range} (${orientationWord}). Tap ${anchorCoord} again to ${ship.placed ? 'move' : 'place'}.`;
        }
        return `${ship.name} fits at ${range} (${orientationWord}). Click to ${ship.placed ? 'reposition' : 'place'}.`;
      }

      if (this.isFleetReady) {
        if (ship.placed) {
          return `All 3 ships placed. Pick a new square to reposition ${ship.name}, or click Deploy Fleet.`;
        }
        return 'All 3 ships placed. Select any ship to reposition, or click Deploy Fleet.';
      }

      if (ship.placed) {
        return `Repositioning ${ship.name} (${this.formatShipRange(ship.coordinates)}). Choose a new square or Clear Ship.`;
      }

      return `Select a square for ${ship.name} (size ${ship.size}, ${orientationWord}). Press Space or tap Orientation to rotate.`;
    },
    latestShotCaption(): {
      isOutgoing: boolean;
      actor: string;
      coord: string;
      hit: boolean;
      sunkShipName: string | null;
      symbol: string;
      outcome: string;
    } | null {
      const last = this.gameState.lastShotResult;
      if (!last) return null;
      const isOutgoing = last.player === this.player;
      const coord = this.formatCoord(last.row, last.col);
      const symbol = last.sunkShipName ? '◆' : (last.hit ? '✕' : '○');
      const outcome = last.sunkShipName
        ? `SUNK ${last.sunkShipName.toUpperCase()}!`
        : (last.hit ? 'HIT' : 'MISS');
      return {
        isOutgoing,
        actor: isOutgoing ? 'You' : 'Opponent',
        coord,
        hit: last.hit,
        sunkShipName: last.sunkShipName,
        symbol,
        outcome,
      };
    },
    lastOutgoingShot(): { coord: string; symbol: string; label: string } | null {
      const shots = this.player === 1 ? this.gameState.p1Shots : this.gameState.p2Shots;
      if (!shots || shots.length === 0) return null;
      const [row, col] = shots[shots.length - 1];
      const sunkShip = this.getSunkShipAt(this.opponentPlayerNum, row, col);
      const hit = this.isHit(row, col);
      return {
        coord: this.formatCoord(row, col),
        symbol: sunkShip ? '◆' : (hit ? '✕' : '○'),
        label: sunkShip ? `Sunk ${sunkShip.name}` : (hit ? 'Hit' : 'Miss'),
      };
    },
    lastIncomingShot(): { coord: string; symbol: string; label: string } | null {
      const shots = this.player === 1 ? this.gameState.p2Shots : this.gameState.p1Shots;
      if (!shots || shots.length === 0) return null;
      const [row, col] = shots[shots.length - 1];
      const sunkShip = this.getSunkShipAt(this.player, row, col);
      const hit = this.isEnemyHit(row, col);
      return {
        coord: this.formatCoord(row, col),
        symbol: sunkShip ? '◆' : (hit ? '✕' : '○'),
        label: sunkShip ? `Sunk ${sunkShip.name}` : (hit ? 'Hit' : 'Miss'),
      };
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
      if (newPhase !== 'placement') {
        this.previewAnchor = null;
        this.lockedErrorAnchor = null;
      }
      if (newPhase === 'playing') {
        this.activeMobileTab = 'target';
        this.hasUnreadEnemyShot = false;
      }
    },
    'gameState.lastShotResult'(newShot) {
      if (newShot && newShot.player !== this.player && this.activeMobileTab === 'target') {
        this.hasUnreadEnemyShot = true;
      }
    },
    player(newSeat, oldSeat) {
      if (oldSeat && newSeat !== oldSeat && this.gameState.phase === 'placement' && !this.hasPlaced) {
        this.resetFleet();
      }
    },
  },
  mounted() {
    window.addEventListener('keydown', this.handleKeyDown);
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.handleKeyDown);
  },
  methods: {
    colLabel(col: number): string {
      return String.fromCharCode(65 + col);
    },
    formatCoord(row: number, col: number): string {
      return `${this.colLabel(col)}${row + 1}`;
    },
    formatShipRange(coords: [number, number][]): string {
      if (!coords.length) return '';
      const first = coords[0];
      const last = coords[coords.length - 1];
      return `${this.formatCoord(first[0], first[1])}–${this.formatCoord(last[0], last[1])}`;
    },
    shipInitial(name: string): string {
      return name ? name[0].toUpperCase() : 'S';
    },
    isCoarsePointer(): boolean {
      return typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
    },
    isSeatPlaced(seat: number): boolean {
      return seat === 1 ? this.gameState.p1Placed : this.gameState.p2Placed;
    },
    getShipsForSeat(seat: number): Ship[] {
      return (seat === 1 ? this.gameState.p1Ships : this.gameState.p2Ships) || [];
    },
    getShotsAgainstSeat(seat: number): [number, number][] {
      return (seat === 1 ? this.gameState.p2Shots : this.gameState.p1Shots) || [];
    },
    isShipSunk(ship: Ship, shotsAgainst: [number, number][]): boolean {
      if (ship.coordinates.length < ship.size) return false;
      return ship.coordinates.every(([r, c]) =>
        shotsAgainst.some(([sr, sc]) => sr === r && sc === c)
      );
    },
    getSunkShipAt(seat: number, row: number, col: number): Ship | null {
      const ships = this.getShipsForSeat(seat);
      const shotsAgainst = this.getShotsAgainstSeat(seat);
      for (const ship of ships) {
        if (
          this.isShipSunk(ship, shotsAgainst) &&
          ship.coordinates.some(([r, c]) => r === row && c === col)
        ) {
          return ship;
        }
      }
      return null;
    },
    getRemainingShipCount(seat: number): number {
      const ships = this.getShipsForSeat(seat);
      const shotsAgainst = this.getShotsAgainstSeat(seat);
      if (ships.length === 0) return 3;
      return ships.filter((ship) => !this.isShipSunk(ship, shotsAgainst)).length;
    },
    handleKeyDown(e: KeyboardEvent) {
      if (this.gameState.phase !== 'placement' || this.hasPlaced) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        this.toggleOrientation();
      }
    },
    isMyTurn(): boolean {
      return this.gameState.phase === 'playing' && this.player === this.gameState.currentPlayer;
    },
    switchMobileTab(tab: 'target' | 'fleet') {
      this.activeMobileTab = tab;
      if (tab === 'fleet') {
        this.hasUnreadEnemyShot = false;
      }
    },
    toggleOrientation() {
      this.placementOrientation = this.placementOrientation === 'H' ? 'V' : 'H';
    },
    selectShip(idx: number) {
      this.selectedShipIndex = idx;
      this.previewAnchor = null;
      this.lockedErrorAnchor = null;
    },
    removeShip(idx: number) {
      this.fleet[idx].placed = false;
      this.fleet[idx].coordinates = [];
      this.previewAnchor = null;
      this.lockedErrorAnchor = null;
    },
    resetFleet() {
      this.fleet = createInitialDraftFleet();
      this.selectedShipIndex = 0;
      this.placementOrientation = 'H';
      this.previewAnchor = null;
      this.lockedErrorAnchor = null;
    },
    confirmFleet() {
      if (!this.isFleetReady || !this.socket || this.hasPlaced) return;
      this.previewAnchor = null;
      this.lockedErrorAnchor = null;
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
      if (this.gameState.phase !== 'playing' || !this.isMyTurn() || !this.socket) return;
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
        coords.push(orientation === 'H' ? [r, c + i] : [r + i, c]);
      }
      return coords;
    },
    evaluatePlacement(coords: [number, number][], shipIndex: number): PlacementValidation {
      for (const [r, c] of coords) {
        if (c > 5 || c < 0) return { valid: false, reason: 'oob-right' };
        if (r > 5 || r < 0) return { valid: false, reason: 'oob-bottom' };
      }
      for (const [r, c] of coords) {
        const conflict = this.fleet.find((s, idx) =>
          idx !== shipIndex &&
          s.placed &&
          s.coordinates.some(([sr, sc]) => sr === r && sc === c)
        );
        if (conflict) {
          return {
            valid: false,
            reason: 'overlap',
            overlapShip: conflict.name,
            overlapCoord: this.formatCoord(r, c),
          };
        }
      }
      return { valid: true, reason: 'ok' };
    },
    onPlacementCellHover(row: number, col: number) {
      if (this.isCoarsePointer()) return;
      this.previewAnchor = [row, col];
      this.lockedErrorAnchor = null;
    },
    onPlacementCellLeave() {
      if (this.isCoarsePointer()) return;
      this.previewAnchor = null;
    },
    onPlacementCellFocus(row: number, col: number) {
      if (this.isCoarsePointer()) return;
      this.previewAnchor = [row, col];
      this.lockedErrorAnchor = null;
    },
    onPlacementCellClick(row: number, col: number) {
      const ship = this.selectedShip;
      if (!ship) return;

      const coords = this.computeCoordinates(row, col, ship.size, this.placementOrientation);
      const validation = this.evaluatePlacement(coords, this.selectedShipIndex);

      if (this.isCoarsePointer()) {
        const sameAnchor = this.previewAnchor && this.previewAnchor[0] === row && this.previewAnchor[1] === col;
        if (!sameAnchor || !validation.valid) {
          this.previewAnchor = [row, col];
          this.lockedErrorAnchor = validation.valid ? null : [row, col];
          return;
        }
      }

      if (validation.valid) {
        ship.coordinates = coords;
        ship.placed = true;
        this.previewAnchor = null;
        this.lockedErrorAnchor = null;
        const nextIdx = this.fleet.findIndex((s) => !s.placed);
        if (nextIdx !== -1) {
          this.selectedShipIndex = nextIdx;
        }
      } else {
        this.lockedErrorAnchor = [row, col];
      }
    },
    isPreviewCell(row: number, col: number): boolean {
      return this.previewCoords.some(([r, c]) => r === row && c === col);
    },
    getPlacedShipAt(row: number, col: number): DraftShip | null {
      return this.fleet.find((s) =>
        s.placed && s.coordinates.some(([sr, sc]) => sr === row && sc === col)
      ) || null;
    },
    getPlacementCellAriaLabel(row: number, col: number): string {
      const coord = this.formatCoord(row, col);
      const occupied = this.getPlacedShipAt(row, col);
      if (occupied) {
        return `${coord}, ${occupied.name} placed`;
      }
      return `Place ${this.selectedShip.name} at ${coord}`;
    },
    getPlacementCellClass(row: number, col: number): string {
      const isPreview = this.isPreviewCell(row, col);
      const occupied = this.getPlacedShipAt(row, col);
      const isSelectedShipCell = this.selectedShip?.placed &&
        this.selectedShip.coordinates.some(([sr, sc]) => sr === row && sc === col);

      if (isPreview) {
        return this.previewValidation.valid
          ? 'bg-emerald-500/30 border-emerald-600 text-emerald-900 dark:text-emerald-100'
          : 'bg-rose-500/30 border-rose-600 text-rose-900 dark:text-rose-100';
      }

      if (isSelectedShipCell) {
        return 'bg-blue-500/75 text-white border-black border-dashed';
      }

      if (occupied) {
        return 'bg-blue-600 text-white border-black';
      }

      return 'bg-white dark:bg-neo-card-bg border-neo-border/25 [@media(hover:hover)]:hover:border-neo-border [@media(hover:hover)]:hover:bg-neo-secondary/20 active:bg-neo-secondary/30';
    },
    // COMBAT PHASE HELPERS
    getOwnDeployedShip(row: number, col: number): Ship | null {
      const ownShips = this.getShipsForSeat(this.player);
      return ownShips.find((s) => s.coordinates.some(([sr, sc]) => sr === row && sc === col)) || null;
    },
    getOpponentShipAt(row: number, col: number): Ship | null {
      const opponentShips = this.getShipsForSeat(this.opponentPlayerNum);
      return opponentShips.find((s) => s.coordinates.some(([sr, sc]) => sr === row && sc === col)) || null;
    },
    hasShot(row: number, col: number): boolean {
      const shots = this.player === 1 ? this.gameState.p1Shots : this.gameState.p2Shots;
      return shots?.some(([r, c]) => r === row && c === col) || false;
    },
    isHit(row: number, col: number): boolean {
      const opponentShips = this.getShipsForSeat(this.opponentPlayerNum);
      return opponentShips.some((s) => s.coordinates.some(([sr, sc]) => sr === row && sc === col));
    },
    isTargetSunk(row: number, col: number): boolean {
      return !!this.getSunkShipAt(this.opponentPlayerNum, row, col);
    },
    hasEnemyShot(row: number, col: number): boolean {
      const shots = this.player === 1 ? this.gameState.p2Shots : this.gameState.p1Shots;
      return shots?.some(([r, c]) => r === row && c === col) || false;
    },
    isEnemyHit(row: number, col: number): boolean {
      const ownShips = this.getShipsForSeat(this.player);
      return ownShips.some((s) => s.coordinates.some(([sr, sc]) => sr === row && sc === col));
    },
    isHomeSunk(row: number, col: number): boolean {
      return !!this.getSunkShipAt(this.player, row, col);
    },
    getTargetCellAriaLabel(row: number, col: number): string {
      const coord = this.formatCoord(row, col);
      const sunk = this.getSunkShipAt(this.opponentPlayerNum, row, col);
      if (sunk) return `${coord}: sunk ${sunk.name}`;
      if (this.hasShot(row, col)) {
        return `${coord}: ${this.isHit(row, col) ? 'hit' : 'miss'}`;
      }
      return `Fire at ${coord}`;
    },
    getHomeCellAriaLabel(row: number, col: number): string {
      const coord = this.formatCoord(row, col);
      const sunk = this.getSunkShipAt(this.player, row, col);
      if (sunk) return `${coord}: your ${sunk.name} sunk`;
      const ownShip = this.getOwnDeployedShip(row, col);
      if (this.hasEnemyShot(row, col)) {
        return ownShip ? `${coord}: your ${ownShip.name} hit` : `${coord}: enemy miss`;
      }
      return ownShip ? `${coord}: your ${ownShip.name}` : `${coord}: open water`;
    },
    getTargetCellClass(row: number, col: number): string {
      const isLatestOutgoing =
        this.gameState.lastShotResult?.player === this.player &&
        this.gameState.lastShotResult.row === row &&
        this.gameState.lastShotResult.col === col;
      const ring = isLatestOutgoing
        ? ' ring-4 ring-yellow-400 dark:ring-yellow-300 ring-offset-1 dark:ring-offset-neo-card-bg z-10'
        : '';

      if (this.isTargetSunk(row, col)) {
        return 'bg-red-900 dark:bg-red-950 border-black cursor-default' + ring;
      }

      if (this.hasShot(row, col)) {
        const base = this.isHit(row, col)
          ? 'bg-rose-600 dark:bg-rose-700 border-black cursor-default'
          : 'bg-slate-200 dark:bg-slate-800 border-black/60 cursor-default';
        return base + ring;
      }

      if (this.gameOver && this.getOpponentShipAt(row, col)) {
        return 'bg-rose-500/20 border-rose-600 border-dashed cursor-default';
      }

      if (this.isMyTurn() && !this.gameOver) {
        return 'bg-white dark:bg-neo-card-bg border-neo-border/30 cursor-pointer [@media(hover:hover)]:hover:bg-neo-secondary/35 [@media(hover:hover)]:hover:border-black active:bg-neo-secondary/50';
      }
      return 'bg-white dark:bg-neo-card-bg border-neo-border/15 cursor-not-allowed opacity-85';
    },
    getMyFleetCellClass(row: number, col: number): string {
      const isLatestIncoming =
        this.gameState.lastShotResult &&
        this.gameState.lastShotResult.player !== this.player &&
        this.gameState.lastShotResult.row === row &&
        this.gameState.lastShotResult.col === col;
      const ring = isLatestIncoming
        ? ' ring-4 ring-yellow-400 dark:ring-yellow-300 ring-offset-1 dark:ring-offset-neo-card-bg z-10'
        : '';

      if (this.isHomeSunk(row, col)) {
        return 'bg-red-900 dark:bg-red-950 border-black' + ring;
      }

      const ownShip = this.getOwnDeployedShip(row, col);
      const enemyShot = this.hasEnemyShot(row, col);

      if (ownShip) {
        return (enemyShot ? 'bg-rose-600 dark:bg-rose-700 border-black' : 'bg-blue-600 dark:bg-blue-700 border-black') + ring;
      }

      if (enemyShot) {
        return 'bg-slate-200 dark:bg-slate-800 border-black/60' + ring;
      }

      return 'bg-white dark:bg-neo-card-bg border-neo-border/20';
    },
  },
});
</script>
