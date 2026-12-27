<template>
  <div class="flex flex-col items-center justify-start min-h-full bg-transparent p-4 pt-8 sm:pt-10 pb-8 select-none">
    <!-- Header Section -->
    <header class="text-center mb-6 sm:mb-8 max-w-md w-full">
      <h1 class="text-4xl sm:text-5xl font-black text-neo-text uppercase tracking-tighter mb-2">
        Gab's Arcade
      </h1>
      <p class="text-neo-text/80 text-sm sm:text-base font-bold">
        Select a game to start playing with your friends.
      </p>
    </header>

    <!-- Join via Room Code Card -->
    <div class="w-full max-w-md bg-white dark:bg-neo-card-bg neo-border neo-shadow p-6 mb-6 rounded-none relative">
      <div class="flex items-center space-x-2.5 mb-4">
        <div class="p-2 bg-white dark:bg-neo-card-bg neo-border-2 text-neo-text rounded-none">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
          </svg>
        </div>
        <div>
          <h2 class="text-base font-black text-neo-text uppercase tracking-wide">Join via Room Code</h2>
          <p class="text-xs font-bold text-neo-text/70">Enter a 6-digit code to jump directly into the game</p>
        </div>
      </div>

      <div class="flex flex-col sm:flex-row gap-3">
        <div class="relative flex-grow">
          <input
            v-model="roomCode"
            @input="onRoomCodeInput"
            @keyup.enter="joinRoomByCode"
            type="text"
            placeholder="ENTER CODE"
            maxlength="6"
            class="w-full pl-4 pr-12 h-[52px] neo-input text-center font-mono tracking-widest text-lg placeholder:font-sans placeholder:tracking-normal placeholder:text-sm uppercase"
            :disabled="isValidating"
            aria-label="Room code input"
          />
          <!-- Camera Scan QR Button inside input -->
          <button
            @click="startScanner"
            class="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-neo-text/50 hover:text-neo-accent transition-colors duration-100 cursor-pointer touch-target"
            title="Scan QR Code"
            aria-label="Scan QR code"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        </div>
        <button
          @click="joinRoomByCode"
          :disabled="isValidating || roomCode.length !== 6"
           class="px-6 h-[52px] bg-neo-accent text-white font-black uppercase tracking-wider neo-btn rounded-none disabled:bg-gray-300 dark:disabled:bg-slate-700 disabled:text-gray-500 dark:disabled:text-slate-500 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 cursor-pointer flex items-center justify-center min-w-[120px]"
        >
          <span v-if="isValidating" class="flex items-center space-x-1.5">
            <svg class="animate-spin -ml-1 mr-1 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span>Joining...</span>
          </span>
          <span v-else>Join Room</span>
        </button>
      </div>

      <transition name="fade">
        <div v-if="validationError" class="mt-3 flex items-center space-x-2 text-red-600 dark:text-red-400 text-xs bg-red-50 dark:bg-red-950/20 p-2.5 neo-border-2 rounded-none font-bold">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span>{{ validationError }}</span>
        </div>
      </transition>
    </div>

    <!-- QR Code Scanner Modal -->
    <div v-if="showScanner" class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 p-4 backdrop-blur-xs animate-[fade_0.2s_ease]">
      <div class="w-full max-w-md bg-white dark:bg-neo-card-bg neo-border neo-shadow-lg p-6 relative flex flex-col items-center rounded-none text-neo-text">
        <button @click="stopScanner" class="absolute top-4 right-4 p-2 text-neo-text/70 hover:text-neo-text transition-colors duration-100 cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <h3 class="text-xl font-black uppercase tracking-wide mb-1">Scan Room QR Code</h3>
        <p class="text-xs font-bold text-neo-text/70 mb-6 text-center">Point your camera at the host's screen</p>

        <div class="relative w-full aspect-square bg-black neo-border overflow-hidden flex items-center justify-center rounded-none">
          <div id="reader" class="w-full h-full"></div>
          <div class="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div class="w-[220px] h-[220px] border-4 border-neo-accent rounded-none relative">
              <div class="w-full h-1 bg-neo-accent absolute top-0 animate-[scan_2s_infinite_linear]"></div>
            </div>
          </div>
        </div>

        <div v-if="scannerError" class="mt-4 text-red-600 dark:text-red-400 text-xs bg-red-50 dark:bg-red-950/20 neo-border-2 p-3 w-full text-center font-bold rounded-none">
          {{ scannerError }}
        </div>
        <button @click="stopScanner" class="mt-6 w-full py-3 bg-neo-secondary text-black font-bold uppercase tracking-wider neo-btn rounded-none">
          Cancel
        </button>
      </div>
    </div>

    <!-- Filter Bar -->
    <div class="w-full max-w-md px-4 sm:px-0 mb-4 relative z-10">
      <div class="flex flex-wrap items-center gap-2">
        <!-- View Mode Dropdown -->
        <div class="relative">
          <button
            @click="showViewDropdown = !showViewDropdown"
            @blur="closeViewDropdown"
            class="h-10 px-3 bg-white dark:bg-neo-card-bg neo-btn text-neo-text cursor-pointer flex items-center focus:outline-none rounded-none"
          >
            <span v-html="currentViewIcon"></span>
          </button>
          <transition name="fade">
            <div
              v-if="showViewDropdown"
              class="absolute left-0 top-full mt-1.5 w-40 bg-white dark:bg-neo-card-bg neo-border neo-shadow-sm z-[60] overflow-hidden rounded-none"
            >
              <button
                v-for="v in viewModes"
                :key="v.value"
                @mousedown.prevent="selectViewMode(v.value)"
                class="w-full px-4 py-2.5 text-left text-sm transition-colors duration-100 cursor-pointer flex items-center space-x-3 text-neo-text"
                :class="viewMode === v.value
                  ? 'bg-neo-secondary text-black font-black'
                  : 'hover:bg-neo-muted/20'
                "
              >
                <span v-html="v.icon" class="w-5 h-5 flex-shrink-0"></span>
                <span>{{ v.label }}</span>
              </button>
            </div>
          </transition>
        </div>

        <!-- Search Input -->
        <div class="relative flex-1">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neo-text/60 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search games..."
            class="w-full pl-10 pr-4 h-10 neo-input neo-shadow-sm text-sm rounded-none"
          />
        </div>

        <!-- Category Filter Dropdown -->
        <div class="relative">
          <button
            @click="showFilterDropdown = !showFilterDropdown"
            @blur="closeFilterDropdown"
            class="h-10 pl-3 pr-9 bg-white dark:bg-neo-card-bg neo-btn text-sm text-neo-text font-bold cursor-pointer flex items-center focus:outline-none w-[100px] rounded-none"
          >
            <span class="truncate">{{ currentFilterLabel }}</span>
            <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 absolute right-3 top-1/2 -translate-y-1/2 text-neo-text/60" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <transition name="fade">
            <div
              v-if="showFilterDropdown"
              class="absolute right-0 top-full mt-1.5 w-44 bg-white dark:bg-neo-card-bg neo-border neo-shadow-sm z-[60] overflow-hidden rounded-none"
            >
              <button
                v-for="f in filters"
                :key="f.value"
                @mousedown.prevent="selectFilter(f.value)"
                class="w-full px-4 py-2.5 text-left text-sm transition-colors duration-100 cursor-pointer text-neo-text"
                :class="activeFilter === f.value
                  ? 'bg-neo-secondary text-black font-black'
                  : 'hover:bg-neo-muted/20'
                "
              >
                <span class="flex items-center space-x-2.5">
                  <svg v-if="activeFilter === f.value" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span v-else class="w-4" />
                  <span>{{ f.label }}</span>
                </span>
              </button>
            </div>
          </transition>
        </div>
        <DarkModeToggle />
      </div>
    </div>

    <!-- Games Display Section -->
    <main class="w-full max-w-md relative px-4 sm:px-0" role="region" aria-label="Games list">
      <component :is="activeComponent" :games="filteredGames" @select-game="handleSelectGame" />
    </main>

    <!-- Footer -->
    <footer class="mt-12 pb-6 text-gray-500 dark:text-gray-400 text-xs text-center flex flex-col items-center space-y-1">
      <p>© 2026 Gab Samonte.</p>
      <div class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] font-medium">
        <a
          href="https://bygab.dev"
          aria-label="More projects on bygab.dev"
          title="bygab.dev"
          class="inline-flex items-center text-neo-text/75 hover:text-neo-accent transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neo-accent"
        >
          <svg class="h-3.5 w-auto fill-current translate-y-[1px]" viewBox="0 0 310 96" aria-hidden="true">
            <path fill-rule="evenodd" d="M0 0h16v27q6-8 17-8c15 0 25 12 25 29S48 77 33 77q-12 0-17-9v7H0zm29 33c-8 0-13 6-13 15s5 15 13 15 13-6 13-15-5-15-13-15Z"/>
            <path d="M55 21h17l12 34 11-34h17L90 78Q84 96 66 96h-7V83h6q8 0 10-8Z"/>
            <path fill-rule="evenodd" d="M151 21h16v48q0 27-30 27-23 0-27-18h17q2 6 11 6 13 0 13-14v-5q-6 8-17 8c-15 0-25-11-25-27 0-15 10-27 25-27q11 0 17 8zm-13 12c-8 0-13 5-13 13s5 14 13 14 13-6 13-14-5-13-13-13Z"/>
            <path fill-rule="evenodd" d="M211 75v-6q-6 8-19 8c-12 0-20-7-20-17 0-13 9-17 23-19l15-2v-1q0-7-10-7-9 0-10 7h-16q2-19 27-19 25 0 25 22v34zm-1-26-11 2q-11 1-11 8 0 6 9 6 13 0 13-13Z"/>
            <path transform="translate(232 0)" fill-rule="evenodd" d="M0 0h16v27q6-8 17-8c15 0 25 12 25 29S48 77 33 77q-12 0-17-9v7H0zm29 33c-8 0-13 6-13 15s5 15 13 15 13-6 13-15-5-15-13-15Z"/>
            <path fill="var(--neo-accent)" d="M295 60h15v15h-15z"/>
          </svg>
        </a>
        <span aria-hidden="true">·</span>
        <button @click="openBugReport" class="hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer underline">
          Report a Bug
        </button>
      </div>
    </footer>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType } from 'vue';
import { Socket } from 'socket.io-client';
import gamesData from '../assets/games.json';
import CarouselView from './menu/CarouselView.vue';
import ListView from './menu/ListView.vue';
import GridView from './menu/GridView.vue';
import DarkModeToggle from './ui/DarkModeToggle.vue';

export default defineComponent({
  name: 'Menu',
  components: {
    CarouselView,
    ListView,
    DarkModeToggle,
    GridView,
  },
  props: {
    socket: {
      type: Object as PropType<Socket | null>,
      required: true,
    },
  },
  provide() {
    return {
      getHostingGameId: () => this.hostingGameId,
    };
  },
  data() {
    return {
      games: gamesData.filter((g) => g.status === 'active'),
      viewMode: localStorage.getItem('gamesViewMode') || 'grid',
      roomCode: '',
      validationError: '',
      isValidating: false,
      hasAutoJoined: false,
      showScanner: false,
      html5Qrcode: null as any | null,
      scannerError: '',
      activeFilter: 'all',
      searchQuery: '',
      showFilterDropdown: false,
      showViewDropdown: false,
      hostingGameId: '',
      filters: [
        { label: 'All', value: 'all' },
        { label: 'Play Vs AI', value: 'ai' },
        { label: 'Single Player', value: 'single' },
        { label: 'Multiplayer', value: 'multiplayer' },
      ],
      viewModes: [
        { label: 'Carousel', value: 'carousel', icon: '<svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="7" y="4" width="10" height="16" rx="2" /><rect x="2" y="6" width="3" height="12" rx="1" opacity="0.6" /><rect x="19" y="6" width="3" height="12" rx="1" opacity="0.6" /></svg>' },
        { label: 'List', value: 'list', icon: '<svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" stroke-width="2.5" /></svg>' },
        { label: 'Grid', value: 'grid', icon: '<svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></svg>' },
      ],
    };
  },
  computed: {
    activeComponent() {
      if (this.viewMode === 'list') return 'ListView';
      if (this.viewMode === 'grid') return 'GridView';
      return 'CarouselView';
    },
    filteredGames() {
      let result = this.games;
      const query = this.searchQuery.toLowerCase().trim();

      if (this.activeFilter === 'ai') {
        result = result.filter((g: any) => g.tags?.includes('ai'));
      } else if (this.activeFilter === 'single') {
        result = result.filter((g: any) => g.tags?.includes('single'));
      } else if (this.activeFilter === 'multiplayer') {
        result = result.filter((g: any) => g.tags?.includes('multiplayer'));
      }

      if (query) {
        result = result.filter((g: any) =>
          g.name.toLowerCase().includes(query)
        );
      }

      return result;
    },
    currentFilterLabel() {
      const found = this.filters.find((f: any) => f.value === this.activeFilter);
      return found ? found.label : 'All';
    },
    currentViewIcon() {
      const found = this.viewModes.find((v: any) => v.value === this.viewMode);
      return found ? found.icon : '';
    },
  },
  watch: {
    viewMode(newMode) {
      localStorage.setItem('gamesViewMode', newMode);
    },
    socket: {
      immediate: true,
      handler(newSocket, oldSocket) {
        if (oldSocket) {
          oldSocket.off('room-validated', this.handleRoomValidated);
          oldSocket.off('room-validation-error', this.handleRoomValidationError);
          oldSocket.off('room-error', this.handleRoomError);
          oldSocket.off('disconnect', this.handleDisconnect);
        }
        if (newSocket) {
          newSocket.on('room-validated', this.handleRoomValidated);
          newSocket.on('room-validation-error', this.handleRoomValidationError);
          newSocket.on('room-error', this.handleRoomError);
          newSocket.on('disconnect', this.handleDisconnect);
          this.checkAutoJoin();
        }
      },
    },
  },
  mounted() {
    // Handled by reactive socket watcher to prevent race conditions
  },
  beforeUnmount() {
    if (this.html5Qrcode && this.html5Qrcode.isScanning) {
      this.html5Qrcode.stop().catch(console.error);
    }
    if (this.socket) {
      this.socket.off('room-validated', this.handleRoomValidated);
      this.socket.off('room-validation-error', this.handleRoomValidationError);
      this.socket.off('room-error', this.handleRoomError);
      this.socket.off('disconnect', this.handleDisconnect);
    }
  },
  methods: {
    async startScanner() {
      this.showScanner = true;
      this.scannerError = '';
      this.$nextTick(async () => {
        try {
          const { Html5Qrcode } = await import('html5-qrcode');
          this.html5Qrcode = new Html5Qrcode('reader');
          const config = { fps: 10, qrbox: { width: 220, height: 220 } };
          await this.html5Qrcode.start(
            { facingMode: 'environment' },
            config,
            (decodedText: string) => {
              const code = this.extractRoomCode(decodedText);
              if (code) {
                this.roomCode = code;
                this.stopScanner();
                this.joinRoomByCode();
              } else {
                this.scannerError = 'Invalid QR code. Please scan a valid room code.';
              }
            },
            () => {}
          );
        } catch (err: any) {
          console.error('Failed to start QR scanner:', err);
          this.scannerError = 'Could not access camera: ' + (err.message || err);
        }
      });
    },
    async stopScanner() {
      if (this.html5Qrcode && this.html5Qrcode.isScanning) {
        try {
          await this.html5Qrcode.stop();
        } catch (err) {
          console.error('Failed to stop scanner:', err);
        }
      }
      this.html5Qrcode = null;
      this.showScanner = false;
    },
    extractRoomCode(text: string) {
      const cleanText = text.trim().toUpperCase();
      if (/^[A-Z0-9]{6}$/.test(cleanText)) {
        return cleanText;
      }
      // Support URL extraction if code was shared as URL
      const match = cleanText.match(/[?&]JOIN=([A-Z0-9]{6})/);
      if (match) {
        return match[1];
      }
      return null;
    },
    checkAutoJoin() {
      if (this.hasAutoJoined || !this.socket) return;
      const joinCode = this.$route.query.join;
      if (joinCode && typeof joinCode === 'string' && joinCode.length === 6) {
        this.hasAutoJoined = true;
        this.roomCode = joinCode.toUpperCase();
        this.joinRoomByCode();
        this.$router.replace('/menu');
      }
    },
    onRoomCodeInput() {
      this.roomCode = this.roomCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (this.validationError) {
        this.validationError = '';
      }
    },
    joinRoomByCode() {
      if (this.roomCode.length !== 6) {
        this.validationError = 'Room code must be exactly 6 characters.';
        return;
      }
      if (!this.socket) {
        this.validationError = 'Not connected to game server.';
        return;
      }
      this.isValidating = true;
      this.validationError = '';
      this.socket.emit('validate-room', { roomKey: this.roomCode });
    },
    handleSelectGame(gameId: string) {
      if (gameId === 'escape-room') {
        this.$router.push('/escape-room');
        return;
      }
      if (this.socket && !this.hostingGameId) {
        this.hostingGameId = gameId;
        this.socket.emit('create-room', { gameId });
      }
    },
    handleRoomError() {
      this.hostingGameId = '';
    },
    handleDisconnect() {
      this.hostingGameId = '';
    },
    handleRoomValidated({ roomKey, gameId }: { roomKey: string; gameId: string }) {
      this.isValidating = false;
      if (this.socket) {
        this.socket.emit('join-room', { roomKey, gameId });
      }
    },
    handleRoomValidationError({ message }: { message: string }) {
      this.isValidating = false;
      this.validationError = message;
    },
    openBugReport() {
      window.dispatchEvent(new CustomEvent('open-bug-report'));
    },
    selectFilter(value: string) {
      this.activeFilter = value;
      this.showFilterDropdown = false;
    },
    closeFilterDropdown() {
      setTimeout(() => {
        this.showFilterDropdown = false;
      }, 120);
    },
    selectViewMode(value: string) {
      this.viewMode = value;
      this.showViewDropdown = false;
    },
    closeViewDropdown() {
      setTimeout(() => {
        this.showViewDropdown = false;
      }, 120);
    },
  },
});
</script>

<style scoped>
@keyframes scan {
  0% {
    top: 0%;
  }
  50% {
    top: 100%;
  }
  100% {
    top: 0%;
  }
}
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
