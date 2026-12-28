<template>
  <BaseModal
    :is-open="isOpen"
    title="Match Recap"
    :subtitle="gameName"
    max-width="max-w-xl"
    @close="$emit('close')"
  >
    <template #header-icon>
      <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
        <path stroke-linecap="round" stroke-linejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
      </svg>
    </template>

    <!-- Loading Skeleton -->
    <div v-if="loading" class="space-y-4 py-2" aria-busy="true" aria-label="Analyzing match">
      <div class="space-y-2">
        <div class="h-5 w-32 skeleton neo-border-2"></div>
        <div class="h-7 w-4/5 skeleton neo-border-2"></div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div v-for="n in 4" :key="n" class="h-14 skeleton neo-border-2"></div>
      </div>
      <div class="h-24 w-full skeleton neo-border-2"></div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div class="h-20 skeleton neo-border-2"></div>
        <div class="h-20 skeleton neo-border-2"></div>
      </div>
      <p class="text-center text-xs font-black uppercase tracking-wider text-neo-text/60 animate-pulse">
        Breaking down key moves...
      </p>
    </div>

    <!-- Empty / Error State -->
    <div v-else-if="!report" class="flex flex-col items-center justify-center py-8 space-y-4 text-center">
      <p v-if="error" class="text-xs sm:text-sm font-bold text-red-600 dark:text-red-400 neo-border-2 bg-red-50 dark:bg-red-950/30 px-3 py-2 max-w-sm">
        {{ error }}
      </p>
      <button
        @click="$emit('request-recap')"
        class="bg-neo-secondary text-black font-black uppercase tracking-wider text-xs px-5 py-2.5 rounded-none neo-btn flex items-center space-x-2"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
        <span>{{ error ? 'Try Again' : 'Generate Match Recap' }}</span>
      </button>
    </div>

    <!-- Structured Match Report -->
    <div v-else class="flex flex-col space-y-4">
      <!-- Vibe & Headline -->
      <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="inline-flex items-center px-2.5 py-0.5 bg-neo-secondary border-2 border-black text-black text-[10px] font-black uppercase tracking-widest">
            {{ report.vibe }}
          </span>
          <div v-if="report.source === 'fallback'" class="flex items-center gap-2">
            <span class="text-[10px] font-bold uppercase tracking-wider text-neo-text/60">
              Stats Summary
            </span>
            <button
              v-if="canRetry"
              @click="$emit('retry-recap')"
              class="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 bg-white dark:bg-neo-card-bg text-neo-text neo-border-2 hover:bg-neo-muted/30 transition-colors cursor-pointer"
            >
              Retry AI
            </button>
          </div>
        </div>

        <h3 class="text-lg sm:text-xl font-black uppercase tracking-tight leading-snug text-neo-text">
          {{ report.headline }}
        </h3>
      </div>

      <!-- Deterministic Stat Strip -->
      <div
        v-if="report.stats && report.stats.length > 0"
        class="grid grid-cols-2 sm:grid-cols-4 gap-2"
      >
        <div
          v-for="(stat, idx) in report.stats"
          :key="idx"
          class="bg-neo-bg dark:bg-slate-800/70 neo-border-2 px-2.5 py-2 flex flex-col justify-between min-w-0"
        >
          <span class="text-[10px] font-bold uppercase tracking-wider text-neo-text/60 truncate">
            {{ stat.label }}
          </span>
          <span class="text-xs sm:text-sm font-black font-mono text-neo-text truncate mt-0.5" :title="stat.value">
            {{ stat.value }}
          </span>
        </div>
      </div>

      <!-- Match Story -->
      <div class="bg-white dark:bg-neo-card-bg neo-border-2 p-3.5 text-sm leading-relaxed font-medium text-neo-text/90">
        {{ report.story }}
      </div>

      <!-- Turning Point Callout -->
      <div class="bg-neo-secondary/25 dark:bg-neo-secondary/15 neo-border-2 p-3 space-y-1">
        <div class="text-[10px] font-black uppercase tracking-widest text-neo-text flex items-center gap-1.5">
          <span>⚡</span>
          <span>Turning Point</span>
        </div>
        <p class="text-xs sm:text-sm font-bold leading-relaxed text-neo-text">
          {{ report.turningPoint }}
        </p>
      </div>

      <!-- Player Awards -->
      <div
        v-if="report.awards && report.awards.length > 0"
        class="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
      >
        <div
          v-for="award in report.awards"
          :key="award.player"
          class="bg-white dark:bg-neo-card-bg neo-border-2 neo-shadow-sm p-3 flex flex-col justify-between space-y-1.5"
        >
          <div class="flex items-center gap-1.5">
            <span
              class="w-2.5 h-2.5 rounded-full shrink-0 border border-black"
              :class="award.player === 1 ? 'bg-blue-500' : 'bg-red-500'"
            ></span>
            <span class="text-[11px] font-black uppercase tracking-wider text-neo-text/70 truncate">
              {{ award.playerName }}
            </span>
          </div>
          <div class="flex items-center gap-1.5">
            <span class="text-base leading-none shrink-0" aria-hidden="true">{{ award.emoji }}</span>
            <span class="text-sm font-black uppercase tracking-tight text-neo-text leading-tight">
              {{ award.title }}
            </span>
          </div>
          <p class="text-xs font-medium leading-snug text-neo-text/75">
            {{ award.reason }}
          </p>
        </div>
      </div>

      <!-- Follow-up Conversation -->
      <div v-if="conversation.length > 0" class="border-t-2 border-neo-border/30 pt-3 space-y-2.5">
        <div
          v-for="(msg, idx) in conversation"
          :key="idx"
          class="flex"
          :class="msg.role === 'user' ? 'justify-end' : 'justify-start'"
        >
          <div
            class="max-w-[85%] rounded-none px-3 py-2 text-xs leading-relaxed neo-border-2"
            :class="msg.role === 'user'
              ? 'bg-neo-muted/30 dark:bg-neo-muted/20 text-neo-text font-bold'
              : 'bg-white dark:bg-neo-card-bg text-neo-text/90 font-medium'"
          >
            <p class="font-black text-[10px] uppercase tracking-widest mb-1 text-neo-text/60">
              {{ msg.role === 'user' ? 'You' : 'Arcade Host' }}
            </p>
            <p>{{ msg.content }}</p>
          </div>
        </div>
        <div v-if="askLoading" class="flex justify-start">
          <div class="bg-white dark:bg-neo-card-bg text-neo-text/60 rounded-none px-3 py-2 text-xs font-bold neo-border-2">
            <span class="animate-pulse">Reviewing the replay...</span>
          </div>
        </div>
      </div>

      <!-- Follow-up Input -->
      <div v-if="!questionAsked" class="flex-shrink-0 pt-3 border-t-2 border-neo-border/30">
        <div class="flex items-center space-x-2">
          <input
            :value="question"
            @input="$emit('update:question', ($event.target as HTMLInputElement).value)"
            type="text"
            maxlength="500"
            placeholder="Ask about a move or why you won/lost..."
            class="flex-grow min-w-0 neo-input rounded-none px-3 py-2 text-base sm:text-xs placeholder:text-neo-text/40"
            @keyup.enter="$emit('send-question')"
            :disabled="askLoading"
          />
          <button
            @click="$emit('send-question')"
            :disabled="askLoading || !question.trim()"
            aria-label="Send follow-up question"
            class="bg-neo-accent disabled:bg-gray-300 dark:disabled:bg-slate-700 disabled:text-gray-500 dark:disabled:text-slate-500 text-white rounded-none px-3 py-2 min-w-11 min-h-11 sm:min-w-0 sm:min-h-0 flex items-center justify-center text-xs font-black neo-btn disabled:shadow-none disabled:cursor-not-allowed flex-shrink-0 touch-manipulation"
          >
            <svg v-if="askLoading" class="h-4 w-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </BaseModal>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue';
import type { RecapReport } from '../../types/shared.js';
import type { RecapMessage } from '../../composables/useRecap.js';
import BaseModal from '../ui/BaseModal.vue';

export default defineComponent({
  name: 'AiRecapModal',
  components: { BaseModal },
  props: {
    isOpen: { type: Boolean, required: true },
    report: { type: Object as PropType<RecapReport | null>, default: null },
    loading: { type: Boolean, default: false },
    canRetry: { type: Boolean, default: false },
    error: { type: String, default: '' },
    conversation: { type: Array as PropType<RecapMessage[]>, default: () => [] },
    question: { type: String, default: '' },
    askLoading: { type: Boolean, default: false },
    questionAsked: { type: Boolean, default: false },
    gameName: { type: String, default: '' },
  },
  emits: ['close', 'request-recap', 'retry-recap', 'send-question', 'update:question'],
});
</script>
