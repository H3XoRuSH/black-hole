<template>
  <div class="flex flex-col items-center justify-start min-h-full w-full p-4 pt-6 sm:pt-8 pb-12 select-none">
    <div class="w-full max-w-4xl space-y-5">
      <!-- Header -->
      <header class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <router-link
            to="/menu"
            class="px-3 py-2 min-h-10 bg-white dark:bg-neo-card-bg text-neo-text neo-btn rounded-none text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shrink-0 touch-manipulation"
          >
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            <span>Arcade</span>
          </router-link>
          <div class="min-w-0">
            <h1 class="text-2xl sm:text-3xl font-black uppercase tracking-tight text-neo-text leading-none">
              Escape Rooms
            </h1>
            <p class="text-xs font-bold text-neo-text/70 mt-1">
              Solo puzzle adventures · Progress auto-saves
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <span class="px-3 py-1.5 bg-neo-secondary text-black border-2 border-black font-mono font-black text-xs uppercase tracking-wider shadow-[2px_2px_0_#000]">
            {{ escapedCount }} / {{ totalRooms }} Escaped
          </span>
        </div>
      </header>

      <!-- Search & Difficulty Filter -->
      <div class="flex flex-col sm:flex-row gap-2.5">
        <div class="relative flex-1 min-w-0">
          <svg class="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neo-text/60 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Search escape rooms..."
            class="w-full min-w-0 pl-10 pr-4 h-11 text-sm neo-input neo-shadow-sm rounded-none"
          />
        </div>
        <select
          v-model="difficultyFilter"
          class="w-full sm:w-48 shrink-0 h-11 text-sm neo-input neo-shadow-sm rounded-none px-3 cursor-pointer font-bold"
          aria-label="Filter by difficulty"
        >
          <option value="">All Difficulties</option>
          <option value="very-easy">Very Easy</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
          <option value="extreme">Extreme</option>
        </select>
      </div>

      <!-- Empty State -->
      <div
        v-if="filteredRooms.length === 0"
        class="bg-white dark:bg-neo-card-bg neo-border neo-shadow p-10 text-center text-sm font-bold text-neo-text/70"
      >
        No escape rooms match your filter.
      </div>

      <!-- Visual 10-Room Grid -->
      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <article
          v-for="room in filteredRooms"
          :key="room.id"
          class="bg-white dark:bg-neo-card-bg text-neo-text neo-border neo-shadow-sm hover:neo-shadow transition-all duration-150 flex flex-col overflow-hidden group"
        >
          <!-- Cover Art -->
          <div
            @click="playRoom(room.id)"
            class="relative aspect-[16/9] overflow-hidden cursor-pointer border-b-2 border-black bg-stone-900"
          >
            <img
              v-if="roomImage(room.id)"
              :src="roomImage(room.id)"
              :alt="room.name"
              class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
              loading="lazy"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"></div>

            <!-- Top-left feature / status pill -->
            <div class="absolute top-2 left-2 flex flex-wrap gap-1.5">
              <span
                v-if="room.hasScenes"
                class="px-2 py-0.5 bg-amber-400 text-black border border-black text-[10px] font-mono font-black uppercase tracking-wider shadow-[2px_2px_0_#000]"
              >
                ★ Interactive Scene
              </span>
              <span
                v-if="isRoomEscaped(room.id)"
                class="px-2 py-0.5 bg-emerald-500 text-black border border-black text-[10px] font-mono font-black uppercase tracking-wider shadow-[2px_2px_0_#000]"
              >
                ✓ Escaped
              </span>
              <span
                v-else-if="getSolvedCount(room.id) > 0"
                class="px-2 py-0.5 bg-cyan-400 text-black border border-black text-[10px] font-mono font-black uppercase tracking-wider shadow-[2px_2px_0_#000]"
              >
                {{ getSolvedCount(room.id) }}/{{ room.puzzleCount }} Solved
              </span>
            </div>

            <!-- Bottom-left difficulty pill -->
            <div class="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
              <span
                class="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full"
                :class="difficultyBadgeClass(room.difficulty)"
              >
                {{ difficultyLabel(room.difficulty) }}
              </span>
              <span class="text-[11px] font-mono font-bold text-white/90 bg-black/65 px-2 py-0.5 border border-white/20">
                {{ room.puzzleCount }} puzzles
              </span>
            </div>
          </div>

          <!-- Room Info -->
          <div class="p-3.5 flex-1 flex flex-col justify-between gap-3">
            <div class="space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <h2 class="font-black text-base uppercase tracking-tight text-neo-text truncate">
                  {{ room.name }}
                </h2>
                <span :class="starColor(room.difficulty)" class="text-xs shrink-0 leading-none">
                  {{ roomStars(room.difficulty) }}
                </span>
              </div>
              <p class="text-xs leading-relaxed line-clamp-2 text-neo-text/75 font-bold">
                {{ room.description }}
              </p>
            </div>

            <!-- Actions -->
            <div class="flex items-center gap-2 pt-1">
              <button
                type="button"
                @click="playRoom(room.id)"
                class="flex-1 py-2.5 px-3 min-h-10 font-black uppercase tracking-wider text-xs neo-btn rounded-none cursor-pointer touch-manipulation"
                :class="hasProgress(room.id) && !isRoomEscaped(room.id)
                  ? 'bg-neo-secondary text-black'
                  : 'bg-neo-accent text-white'"
              >
                {{ actionLabel(room.id) }}
              </button>
              <button
                v-if="hasSave(room.id)"
                type="button"
                @click.stop="resetRoom(room.id)"
                class="px-2.5 py-2.5 min-h-10 bg-white dark:bg-neo-card-bg text-neo-text hover:text-rose-500 neo-btn rounded-none cursor-pointer touch-manipulation"
                title="Reset saved progress"
                :aria-label="`Reset ${room.name} progress`"
              >
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { getRoomImage } from '../../utils/escapeRoomImages.js';
import {
  ESCAPE_ROOM_CATALOG,
  clearRoomSave,
  getAllRoomSaves,
  type EscapeRoomSaveData,
} from '../../utils/escapeRoomCatalog.js';
import { useToast } from '../../composables/useToast.js';

export default defineComponent({
  name: 'EscapeRoomCatalog',
  inheritAttrs: false,
  setup() {
    const router = useRouter();
    const { showToast } = useToast();
    const searchQuery = ref('');
    const difficultyFilter = ref('');
    const saves = ref<Record<string, EscapeRoomSaveData>>({});

    function refreshSaves() {
      saves.value = getAllRoomSaves();
    }

    onMounted(() => {
      refreshSaves();
    });

    const difficultyOrder: Record<string, number> = {
      'very-easy': 0,
      'easy': 1,
      'medium': 2,
      'hard': 3,
      'extreme': 4,
    };

    const visibleRooms = computed(() =>
      ESCAPE_ROOM_CATALOG.filter((r) => !r.hidden)
    );

    const filteredRooms = computed(() => {
      const q = searchQuery.value.toLowerCase().trim();
      const df = difficultyFilter.value;
      return [...visibleRooms.value]
        .filter((r) => {
          if (df && r.difficulty !== df) return false;
          if (!q) return true;
          return (
            r.name.toLowerCase().includes(q)
            || r.description.toLowerCase().includes(q)
            || r.difficulty.toLowerCase().includes(q)
          );
        })
        .sort((a, b) => {
          if (a.hasScenes && !b.hasScenes) return -1;
          if (!a.hasScenes && b.hasScenes) return 1;
          const diff = (difficultyOrder[a.difficulty] ?? 99) - (difficultyOrder[b.difficulty] ?? 99);
          if (diff !== 0) return diff;
          return a.name.localeCompare(b.name);
        });
    });

    const totalRooms = computed(() => visibleRooms.value.length);

    const escapedCount = computed(() =>
      visibleRooms.value.filter((r) => saves.value[r.id]?.phase === 'escaped').length
    );

    function hasSave(roomId: string): boolean {
      return !!saves.value[roomId];
    }

    function isRoomEscaped(roomId: string): boolean {
      return saves.value[roomId]?.phase === 'escaped';
    }

    function getSolvedCount(roomId: string): number {
      return saves.value[roomId]?.solvedNodes?.length || 0;
    }

    function hasProgress(roomId: string): boolean {
      const s = saves.value[roomId];
      if (!s) return false;
      return !!(s.introAcknowledged || s.solvedNodes?.length || s.discoveredItems?.length);
    }

    function actionLabel(roomId: string): string {
      if (isRoomEscaped(roomId)) return 'Play Again';
      if (hasProgress(roomId)) return 'Resume';
      return 'Play';
    }

    function playRoom(roomId: string) {
      if (isRoomEscaped(roomId)) {
        clearRoomSave(roomId);
        refreshSaves();
      }
      router.push(`/escape-room/play/${roomId}`);
    }

    function resetRoom(roomId: string) {
      clearRoomSave(roomId);
      refreshSaves();
      showToast('Room progress reset.', 'info', 2200);
    }

    const roomImage = (id: string): string | undefined => getRoomImage(id);

    const difficultyLabel = (difficulty: string): string => {
      const labels: Record<string, string> = {
        'very-easy': 'Very Easy',
        'easy': 'Easy',
        'medium': 'Medium',
        'hard': 'Hard',
        'extreme': 'Extreme',
      };
      return labels[difficulty] || difficulty;
    };

    const starColor = (difficulty: string): string => {
      const colors: Record<string, string> = {
        'very-easy': 'text-emerald-600 dark:text-emerald-400',
        'easy': 'text-cyan-600 dark:text-cyan-400',
        'medium': 'text-amber-600 dark:text-amber-400',
        'hard': 'text-red-600 dark:text-red-400',
        'extreme': 'text-purple-600 dark:text-purple-400',
      };
      return colors[difficulty] || 'text-neo-text';
    };

    const difficultyBadgeClass = (difficulty: string): string => {
      const badges: Record<string, string> = {
        'very-easy': 'bg-emerald-500 text-black border-2 border-black font-black',
        'easy': 'bg-cyan-400 text-black border-2 border-black font-black',
        'medium': 'bg-yellow-400 text-black border-2 border-black font-black',
        'hard': 'bg-red-500 text-white border-2 border-black font-black',
        'extreme': 'bg-purple-600 text-white border-2 border-black font-black',
      };
      return badges[difficulty] || 'bg-stone-700 text-white border-2 border-black font-black';
    };

    const roomStars = (difficulty: string): string => {
      const count: Record<string, number> = {
        'very-easy': 1,
        'easy': 2,
        'medium': 3,
        'hard': 4,
        'extreme': 5,
      };
      const n = count[difficulty] || 0;
      return '★'.repeat(n) + '☆'.repeat(5 - n);
    };

    return {
      searchQuery,
      difficultyFilter,
      filteredRooms,
      totalRooms,
      escapedCount,
      hasSave,
      isRoomEscaped,
      getSolvedCount,
      hasProgress,
      actionLabel,
      playRoom,
      resetRoom,
      roomImage,
      difficultyLabel,
      starColor,
      difficultyBadgeClass,
      roomStars,
    };
  },
});
</script>
