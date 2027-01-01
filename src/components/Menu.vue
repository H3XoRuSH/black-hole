<template>
  <div class="arcade">
    <div class="shelf">
      <header>
        <h1>
          <img src="/arcade-token.svg" alt="" width="72" height="72" />
          <span>Gab's <b>Arcade</b></span>
        </h1>
        <div class="join">
          <div class="code">
            <input v-model="roomCode" @input="onRoomCodeInput" @keyup.enter="joinRoomByCode"
              placeholder="Room code" maxlength="6" :disabled="isValidating" aria-label="Room code" />
            <button @click="startScanner" title="Scan QR code" aria-label="Scan QR code">
              <svg width="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true">
                <path d="M2 8V2h6m8 0h6v6m0 8v6h-6m-8 0H2v-6M6 6h3v3H6zm9 0h3v3h-3zM6 15h3v3H6zm8-2v4h5m-2-5h2"/>
              </svg>
            </button>
          </div>
          <button class="enter" @click="joinRoomByCode" :disabled="isValidating || roomCode.length !== 6">
            {{ isValidating ? 'Joining...' : 'Join room' }}
          </button>
          <p v-if="validationError" role="alert" class="text-sm font-bold text-red-700 dark:text-red-300">{{ validationError }}</p>
        </div>
        <DarkModeToggle class="theme" />
      </header>

    <!-- QR Code Scanner Modal -->
    <div v-if="showScanner" class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 p-4 backdrop-blur-xs animate-[fade_0.2s_ease]">
      <div class="w-full max-w-md bg-white dark:bg-neo-card-bg neo-border neo-shadow-lg p-6 relative flex flex-col items-center rounded-none text-neo-text">
        <button @click="stopScanner" aria-label="Close scanner" class="absolute top-4 right-4 p-2 text-neo-text/70 hover:text-neo-text transition-colors duration-100 cursor-pointer">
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

      <div class="tools">
        <div class="filters">
          <button v-for="filter in filters" :key="filter.value" :aria-pressed="activeFilter === filter.value"
            @click="activeFilter = filter.value">{{ filter.label }}</button>
        </div>
        <label class="search">
          <svg width="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
            <circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/>
          </svg>
          <input v-model="searchQuery" type="search" placeholder="Search games" aria-label="Search games" />
        </label>
        <div class="views">
          <button v-for="mode in viewModes" :key="mode.value" :title="mode.label + ' view'"
            :aria-label="mode.label + ' view'" :aria-pressed="viewMode === mode.value"
            @click="viewMode = mode.value" v-html="mode.icon"></button>
        </div>
      </div>
      <main :class="'mode-' + viewMode" aria-label="Games">
        <component v-if="filteredGames.length" :is="activeComponent" :games="filteredGames" @select-game="handleSelectGame" />
        <div v-else class="text-center py-12 font-bold">
          <p role="status">No games found</p>
          <button class="underline mt-2" @click="searchQuery = ''; activeFilter = 'all'">Show all games</button>
        </div>
      </main>
    </div>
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
      hostingGameId: '',
      filters: [
        { label: 'All games', value: 'all' },
        { label: 'Vs AI', value: 'ai' },
        { label: 'Solo', value: 'single' },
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

      if (this.activeFilter !== 'all') {
        result = result.filter((g) => g.tags?.includes(this.activeFilter));
      }

      if (query) {
        result = result.filter((g) =>
          g.name.toLowerCase().includes(query)
        );
      }

      return result;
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
      if (this.isValidating) return;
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
      this.isValidating = false;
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

.arcade {
  --ink: #181527;
  --paper: #fffdf8;
  --gold: #ffdc45;
  color: var(--ink);
  padding: 0 22px;
  flex: 1;
}
.dark .arcade {
  --ink: #f7f3ff;
  --paper: #292640;
}
.shelf { max-width: 1140px; margin: auto; }
header, h1, .join, .tools, .filters, .views, .search, .code {
  display: flex;
  align-items: center;
}
header {
  gap: 20px;
  padding: 38px 0 30px;
  border-bottom: 3px solid;
}
h1 {
  gap: 14px;
  margin-right: auto;
  font: 900 clamp(34px, 4vw, 56px)/1 var(--font-display);
  font-stretch: 105%;
  letter-spacing: -.02em;
  text-transform: uppercase;
  white-space: nowrap;
}
h1 img { height: auto; }
h1 span {
  transform: translateY(.07em) skewX(-9deg);
  color: white;
  -webkit-text-stroke: .12em #181527;
  paint-order: stroke fill;
  text-shadow: .04em .13em #181527;
}
h1 b { margin-left: .07em; color: var(--gold); font-weight: inherit; }
.arcade button { cursor: pointer; font-weight: 700; }
.arcade button:focus-visible, .search:focus-within, .code:focus-within {
  outline: 3px solid #9261fa;
  outline-offset: 3px;
}
.join { gap: 12px; position: relative; }
.join p { position: absolute; top: 110%; right: 0; }
.code, .enter, .search, .views, .theme, .filters button {
  border: 3px solid var(--ink);
  border-radius: 9px;
  background: var(--paper);
  box-shadow: 3px 3px #181527;
  height: 44px;
}
.code, .enter { height: 48px; }
.theme { width: 44px; color: inherit; }
.code { width: 183px; }
.code button, .views button {
  height: 100%;
  width: 40px;
  flex: none;
  display: grid;
  place-items: center;
}
.code button:hover { color: #9760ff; }
.join input, .search input {
  min-width: 0;
  width: 100%;
  outline: none;
  padding-left: 14px;
  font-weight: 700;
}
.join input { text-transform: uppercase; letter-spacing: .12em; }
input::placeholder { text-transform: none; letter-spacing: normal; color: inherit; opacity: .68; }
.enter {
  padding: 0 20px;
  color: #181527;
  background: var(--gold);
  white-space: nowrap;
}
.enter:disabled { cursor: default; background: #ffdf80; }
.tools { gap: 16px; margin: 28px 0; }
.filters { gap: 10px; margin-right: auto; }
.filters button { padding: 0 17px; }
.views button { border-radius: 5px; }
.views button[aria-pressed=true], .filters button[aria-pressed=true] {
  color: #181527;
  background: var(--gold);
}
.filters button:hover, .views button:hover, .enter:enabled:hover { background: #ffbd50; color: #181527; }
.search { width: 240px; padding: 0 12px; }
.search input { padding-left: 9px; }
.mode-carousel { max-width: 450px; margin: auto; }
@media (max-width: 940px) {
  header, .tools { flex-wrap: wrap; }
  .filters { order: 1; width: 100%; }
  .search { flex: 1; min-width: 0; }
  h1 img { width: 52px; }
  header { gap: 14px; }
}
@media (max-width: 760px) {
  .arcade { padding: 0 16px; }
  header { padding: 20px 0; gap: 18px 6px; }
  h1 { font-size: clamp(20px, 10vw - 9px, 36px); gap: 8px; }
  h1 img { width: 1.55em; }
  .join { order: 1; width: 100%; flex-wrap: wrap; }
  .join p { position: static; width: 100%; }
  .code { flex: 1; min-width: 0; }
  .enter { padding: 0 14px; }
  .tools { margin: 18px 0 22px; gap: 14px 10px; }
  .filters { gap: 7px; }
  .filters button { padding: 0 3px; flex: auto; font-size: clamp(12px, 3.5vw, 16px); height: 39px; }
  .views button { width: 34px; }
  .search { padding: 0 8px; font-size: 14px; }
}
</style>
