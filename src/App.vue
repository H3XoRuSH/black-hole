<template>
  <div data-barba="wrapper" class="h-dvh bg-neo-bg bg-neo-grid text-neo-text overflow-hidden flex flex-col min-h-0 font-sans">
    <div v-if="showInitialLoader" class="flex-grow flex flex-col items-center justify-center select-none">
      <div class="flex flex-col items-center space-y-6 animate-scale-in">
        <div class="relative w-36 h-36 flex items-center justify-center">
          <div class="absolute inset-0 rounded-full border-4 border-t-indigo-600 border-r-indigo-600/30 dark:border-t-indigo-400 dark:border-r-indigo-400/30 border-b-transparent border-l-transparent animate-spin"></div>
          <img src="/icon-512x512.png" class="absolute w-32 h-32 object-contain rounded-full animate-pulse" alt="Arcade Logo" />
        </div>
        <div class="flex flex-col items-center space-y-2">
          <p class="text-neo-text font-display font-black text-lg uppercase tracking-wider">
            Gab's Arcade
          </p>
          <p class="text-neo-text/50 text-sm font-bold flex items-center gap-1.5">
            <span class="w-1.5 h-1.5 rounded-full bg-neo-accent animate-pulse"></span>
            Connecting to server...
          </p>
        </div>
      </div>
    </div>
    <div v-else ref="scrollContainer" class="flex-grow flex flex-col min-h-0 overflow-y-auto overflow-x-hidden">
      <div
        v-if="connectionStatus === 'offline' && $route.path === '/menu'"
        data-nosnippet
        class="w-full bg-amber-100 dark:bg-amber-950/60 border-b-2 border-neo-border px-4 py-2 text-center text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200 flex items-center justify-center gap-2 shrink-0"
      >
        <span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
        <span>Waking up the game server... Rooms will be ready in a moment.</span>
      </div>
      <router-view
        v-slot="{ Component, route }"
        :socket="socket"
        :player="player"
        :room-key="roomKey"
        :connection-status="connectionStatus"
        :initial-game-state="gameState"
        @update-connection-status="connectionStatus = $event"
        @update-player="player = $event"
        @update-room-key="roomKey = $event"
      >
        <Transition
          :css="false"
          @leave="onTransitionLeave"
          @enter="onTransitionEnter"
          mode="out-in"
        >
          <div
            :key="route.path"
            data-barba="container"
            :data-barba-namespace="String(route.name || 'default')"
            :data-is-game="String(route.path.includes('/game/'))"
            class="flex-grow flex flex-col min-h-0 w-full overflow-x-hidden"
          >
            <component
              :is="Component"
              :socket="socket"
              :player="player"
              :room-key="roomKey"
              :connection-status="connectionStatus"
              :initial-game-state="gameState"
              @update-connection-status="connectionStatus = $event"
              @update-player="player = $event"
              @update-room-key="roomKey = $event"
            />
          </div>
        </Transition>
      </router-view>
    </div>
    <ToastContainer />
    <BugReportModal :socket="socket" />
    <ChatBox
      :socket="socket"
      :room-key="roomKey"
      :players="gameState?.players || []"
    />
  </div>
</template>

<script lang="ts">
import { defineComponent, computed, onMounted, watch, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { useSocket } from './composables/useSocket.js';
import { initBarba, onTransitionLeave, onTransitionEnter } from './utils/barbaTransitions.js';
import ToastContainer from './components/ui/ToastContainer.vue';
import BugReportModal from './components/modals/BugReportModal.vue';
import ChatBox from './components/ui/ChatBox.vue';

export default defineComponent({
  components: { ToastContainer, BugReportModal, ChatBox },
  setup() {
    const router = useRouter() as any;
    const socketState = useSocket(router);

    const showInitialLoader = computed(() => {
      const path = router.currentRoute.value.path;
      return socketState.isInitialLoading.value && path !== '/menu' && path !== '/' && !path.startsWith('/escape-room');
    });

    watch(showInitialLoader, (loading) => {
      if (!loading) {
        nextTick(() => {
          initBarba(router);
        });
      }
    });

    onMounted(() => {
      if (!showInitialLoader.value) {
        nextTick(() => {
          initBarba(router);
        });
      }
    });

    return {
      ...socketState,
      showInitialLoader,
      onTransitionLeave,
      onTransitionEnter,
    };
  },
  watch: {
    $route(to: any) {
      const isLobby = to.path.endsWith('/lobby');
      const isGame = to.path.includes('/game/');
      const isOffline = to.path === '/offline';
      if ((isLobby || isGame) && this.connectionStatus === 'offline') {
        this.$router.push('/offline');
        return;
      }
      if (!isLobby && !isGame && !isOffline) {
        sessionStorage.removeItem('roomData');
        this.roomKey = '';
        this.player = null;
        if (this.connectionStatus !== 'offline') {
          this.connectionStatus = '';
        }
      }
      this.$nextTick(() => {
        if (this.$refs.scrollContainer) {
          (this.$refs.scrollContainer as HTMLElement).scrollTo({
            top: 0,
            behavior: 'smooth',
          });
        }
      });
    },
  },
});
</script>
