<template>
  <!-- Accessible live-region fallback for browsers without document.ariaNotify() -->
  <div class="sr-only">
    <p v-if="politeAnnouncement || assertiveAnnouncement">Screen reader notifications</p>
    <div aria-live="polite" aria-atomic="true">{{ politeAnnouncement }}</div>
    <div aria-live="assertive" aria-atomic="true">{{ assertiveAnnouncement }}</div>
  </div>

  <div
    ref="regionRef"
    role="region"
    aria-label="Notifications"
    :popover="supportsPopover ? 'manual' : undefined"
    class="arcade-toast-region"
    :class="{ 'is-desktop': isDesktop, 'has-toasts': toasts.length > 0 }"
  >
    <div
      ref="stackRef"
      class="toast-stack relative w-full"
      :class="toasts.length > 0 ? 'pointer-events-auto' : 'pointer-events-none'"
      :style="{ height: stackHeight + 'px' }"
      @pointerenter="onPointerEnter"
      @pointerleave="onPointerLeave"
      @focusin="onFocusIn"
      @focusout="onFocusOut"
    >
      <Transition name="toast-clear">
        <button
          v-if="isExpanded && toasts.length >= 2"
          type="button"
          class="toast-clear-btn absolute right-0 z-[60] bg-white dark:bg-neo-card-bg text-neo-text neo-border-2 neo-shadow-sm px-2.5 py-1 text-[11px] font-black uppercase tracking-wider cursor-pointer hover:bg-neo-secondary hover:text-black transition-colors"
          :style="clearAllStyle"
          @click="onClearAll"
        >
          Clear all ({{ toasts.length }})
        </button>
      </Transition>

      <TransitionGroup
        name="toast"
        tag="div"
        class="relative w-full h-full"
        @after-leave="onAfterLeave"
      >
        <div
          v-for="(toast, index) in toasts"
          :key="toast.id"
          class="toast-card absolute left-0 right-0 flex flex-col rounded-none neo-border neo-shadow-sm text-sm font-black overflow-hidden uppercase tracking-wider"
          :class="[
            bgClass(toast.type),
            isDesktop ? 'bottom-0 origin-top' : 'top-0 origin-bottom',
            { 'cursor-pointer': toasts.length > 1 && !isExpanded },
          ]"
          :style="cardStyle(toast, index)"
          :aria-hidden="!isExpanded && index >= MAX_VISIBLE ? 'true' : undefined"
          @click="onCardClick(index)"
        >
          <div
            :ref="(el) => setInnerRef(toast.id, el as HTMLElement | null)"
            class="toast-inner flex flex-col"
          >
            <div class="flex items-start gap-2 px-4 py-3">
              <span class="flex-1 min-w-0 break-words leading-snug">{{ toast.message }}</span>
              <span
                v-if="toast.count > 1"
                class="shrink-0 px-1.5 py-0.5 text-[10px] leading-none font-black border-2 border-current self-center"
                :aria-label="`${toast.count} times`"
              >
                ×{{ toast.count }}
              </span>
              <button
                v-if="index === 0 && !isExpanded && toasts.length > 1"
                type="button"
                class="shrink-0 px-1.5 py-0.5 text-[10px] leading-none font-black border-2 border-current self-center cursor-pointer hover:opacity-80 transition-opacity"
                :aria-label="`Expand ${toasts.length} notifications`"
                :aria-expanded="isExpanded"
                @click.stop="toggleExpand"
              >
                +{{ toasts.length - 1 }}
              </button>
              <button
                :ref="(el) => setCloseBtnRef(toast.id, el as HTMLButtonElement | null)"
                type="button"
                class="text-current opacity-70 hover:opacity-100 transition-opacity cursor-pointer shrink-0 touch-target flex items-center justify-center -my-2 -mr-2 sm:my-0 sm:mr-0"
                :aria-label="`Dismiss notification: ${toast.message}`"
                @click.stop="dismissToast(toast.id, index)"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div
              v-if="toast.duration > 0"
              :key="toast.updatedAt"
              class="toast-progress h-1.5 bg-current/30"
              :class="{ 'is-paused': isPaused }"
              :style="{ animationDuration: toast.duration + 'ms' }"
            />
          </div>
        </div>
      </TransitionGroup>
    </div>
  </div>
</template>

<script lang="ts">
import {
  defineComponent,
  ref,
  reactive,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
} from 'vue';
import { useToast, type Toast, type ToastType } from '../../composables/useToast.js';

const MAX_VISIBLE = 3;
const STACK_OFFSET = 12;
const SCALE_STEP = 0.05;
const EXPANDED_GAP = 10;
const CLEAR_BAR_HEIGHT = 34;
const BORDER_VERTICAL_PX = 8; // 4px top + 4px bottom from .neo-border
const DEFAULT_TOAST_HEIGHT = 58;

export default defineComponent({
  name: 'ToastContainer',
  setup() {
    const {
      toasts,
      isPaused,
      removeToast,
      clearToasts,
      pauseToasts,
      resumeToasts,
    } = useToast();

    const regionRef = ref<HTMLElement | null>(null);
    const stackRef = ref<HTMLElement | null>(null);
    const isDesktop = ref(typeof window !== 'undefined' ? window.innerWidth >= 640 : true);
    const isHovered = ref(false);
    const isFocusWithin = ref(false);
    const isTouchExpanded = ref(false);
    const supportsPopover = ref(
      typeof HTMLElement !== 'undefined'
      && Object.hasOwn(HTMLElement.prototype, 'popover')
    );

    const politeAnnouncement = ref('');
    const assertiveAnnouncement = ref('');
    let announcementToggle = false;
    let previousFocus: HTMLElement | null = null;
    let hidePopoverFallbackTimer: ReturnType<typeof setTimeout> | null = null;

    const heights = reactive<Record<number, number>>({});
    const innerElements = new Map<number, HTMLElement>();
    const closeButtons = new Map<number, HTMLButtonElement>();
    let resizeObserver: ResizeObserver | null = null;
    let mediaQuery: MediaQueryList | null = null;

    const isExpanded = computed(() => {
      if (toasts.value.length <= 1) {
        return false;
      }
      return isHovered.value || isFocusWithin.value || isTouchExpanded.value;
    });

    function getHeight(id: number) {
      return heights[id] || DEFAULT_TOAST_HEIGHT;
    }

    const frontHeight = computed(() => {
      const front = toasts.value[0];
      return front ? getHeight(front.id) : 0;
    });

    const expandedToastsHeight = computed(() => {
      if (toasts.value.length === 0) {
        return 0;
      }
      let total = 0;
      for (let i = 0; i < toasts.value.length; i++) {
        total += getHeight(toasts.value[i].id);
        if (i < toasts.value.length - 1) {
          total += EXPANDED_GAP;
        }
      }
      return total;
    });

    const stackHeight = computed(() => {
      const count = toasts.value.length;
      if (count === 0) {
        return 0;
      }
      if (isExpanded.value) {
        const clearSpace = count >= 2 ? CLEAR_BAR_HEIGHT : 0;
        return expandedToastsHeight.value + clearSpace;
      }
      const visibleBackCount = Math.min(count - 1, MAX_VISIBLE - 1);
      return frontHeight.value + visibleBackCount * STACK_OFFSET;
    });

    const clearAllStyle = computed(() => {
      const offset = expandedToastsHeight.value + 8;
      return isDesktop.value
        ? { bottom: `${offset}px` }
        : { top: `${offset}px` };
    });

    function cardStyle(toast: Toast, index: number) {
      const dir = isDesktop.value ? -1 : 1;
      const enterY = isDesktop.value ? '24px' : '-24px';

      if (isExpanded.value) {
        let offsetY = 0;
        for (let i = 0; i < index; i++) {
          offsetY += getHeight(toasts.value[i].id) + EXPANDED_GAP;
        }
        return {
          '--toast-y': `${dir * offsetY}px`,
          '--toast-scale': '1',
          '--toast-opacity': '1',
          '--toast-enter-y': enterY,
          'zIndex': 50 - index,
          'height': heights[toast.id] ? `${heights[toast.id]}px` : undefined,
        };
      }

      if (index === 0) {
        return {
          '--toast-y': '0px',
          '--toast-scale': '1',
          '--toast-opacity': '1',
          '--toast-enter-y': enterY,
          'zIndex': 50,
          'height': heights[toast.id] ? `${heights[toast.id]}px` : undefined,
        };
      }

      if (index < MAX_VISIBLE) {
        return {
          '--toast-y': `${dir * index * STACK_OFFSET}px`,
          '--toast-scale': String(1 - index * SCALE_STEP),
          '--toast-opacity': '1',
          '--toast-enter-y': enterY,
          'zIndex': 50 - index,
          'height': frontHeight.value ? `${frontHeight.value}px` : undefined,
        };
      }

      return {
        '--toast-y': `${dir * MAX_VISIBLE * STACK_OFFSET}px`,
        '--toast-scale': String(1 - MAX_VISIBLE * SCALE_STEP),
        '--toast-opacity': '0',
        '--toast-enter-y': enterY,
        'zIndex': 50 - index,
        'height': frontHeight.value ? `${frontHeight.value}px` : undefined,
        'pointerEvents': 'none',
      };
    }

    function measureElement(id: number, el: HTMLElement) {
      const nextHeight = Math.ceil(el.getBoundingClientRect().height) + BORDER_VERTICAL_PX;
      if (nextHeight > BORDER_VERTICAL_PX && heights[id] !== nextHeight) {
        heights[id] = nextHeight;
      }
    }

    function setInnerRef(id: number, el: HTMLElement | null) {
      const existing = innerElements.get(id);
      if (existing && existing !== el) {
        resizeObserver?.unobserve(existing);
        innerElements.delete(id);
      }
      if (el) {
        innerElements.set(id, el);
        el.dataset.toastMeasureId = String(id);
        measureElement(id, el);
        resizeObserver?.observe(el);
      }
    }

    function setCloseBtnRef(id: number, el: HTMLButtonElement | null) {
      if (el) {
        closeButtons.set(id, el);
      } else {
        closeButtons.delete(id);
      }
    }

    function openPopover() {
      if (!supportsPopover.value || !regionRef.value) {
        return;
      }
      if (hidePopoverFallbackTimer !== null) {
        clearTimeout(hidePopoverFallbackTimer);
        hidePopoverFallbackTimer = null;
      }
      try {
        if (!regionRef.value.matches(':popover-open')) {
          regionRef.value.showPopover();
        }
      } catch {
        // Ignore if element is not yet connected or already open
      }
    }

    function closePopoverIfEmpty() {
      if (!supportsPopover.value || !regionRef.value || toasts.value.length > 0) {
        return;
      }
      if (hidePopoverFallbackTimer !== null) {
        clearTimeout(hidePopoverFallbackTimer);
        hidePopoverFallbackTimer = null;
      }
      try {
        if (regionRef.value.matches(':popover-open')) {
          regionRef.value.hidePopover();
        }
      } catch {
        // Ignore if already closed
      }
    }

    function onAfterLeave() {
      closePopoverIfEmpty();
    }

    function announceToast(toast: Toast) {
      if (typeof document === 'undefined') {
        return;
      }
      const text = toast.count > 1 ? `${toast.message} (${toast.count})` : toast.message;
      const doc = document as Document & {
        ariaNotify?: (message: string, options?: { priority?: 'normal' | 'high' }) => void;
      };

      if (typeof doc.ariaNotify === 'function') {
        doc.ariaNotify(text, { priority: toast.type === 'error' ? 'high' : 'normal' });
        return;
      }

      // Fallback ARIA live region announcement; alternate invisible suffix so repeated identical text still announces
      announcementToggle = !announcementToggle;
      const payload = announcementToggle ? text : `${text}\u200B`;
      if (toast.type === 'error') {
        assertiveAnnouncement.value = payload;
      } else {
        politeAnnouncement.value = payload;
      }
    }

    function syncPauseState() {
      if (isHovered.value || isFocusWithin.value || isTouchExpanded.value) {
        pauseToasts();
      } else {
        resumeToasts();
      }
    }

    function onPointerEnter(event: PointerEvent) {
      if (event.pointerType === 'mouse') {
        isHovered.value = true;
        syncPauseState();
      }
    }

    function onPointerLeave(event: PointerEvent) {
      if (event.pointerType === 'mouse') {
        isHovered.value = false;
        syncPauseState();
      }
    }

    function onFocusIn(event: FocusEvent) {
      const related = event.relatedTarget as HTMLElement | null;
      if (!stackRef.value?.contains(related)) {
        previousFocus = related;
      }
      isFocusWithin.value = true;
      syncPauseState();
    }

    function onFocusOut(event: FocusEvent) {
      const nextTarget = event.relatedTarget as Node | null;
      if (!stackRef.value?.contains(nextTarget)) {
        isFocusWithin.value = false;
        syncPauseState();
      }
    }

    function toggleExpand() {
      if (toasts.value.length <= 1) {
        return;
      }
      isTouchExpanded.value = !isTouchExpanded.value;
      syncPauseState();
    }

    function onCardClick(index: number) {
      if (toasts.value.length > 1 && !isExpanded.value && index === 0) {
        isTouchExpanded.value = true;
        syncPauseState();
      }
    }

    function restoreFocusAfterDismiss(dismissedIndex: number, hadFocusInside: boolean) {
      if (!hadFocusInside) {
        return;
      }
      nextTick(() => {
        const remaining = toasts.value;
        if (remaining.length > 0) {
          const nextToast = remaining[Math.min(dismissedIndex, remaining.length - 1)];
          closeButtons.get(nextToast.id)?.focus();
        } else if (previousFocus && previousFocus.isConnected) {
          previousFocus.focus();
          previousFocus = null;
        }
      });
    }

    function dismissToast(id: number, index: number) {
      const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
      const hadFocusInside = Boolean(activeEl && stackRef.value?.contains(activeEl));
      removeToast(id);
      delete heights[id];
      restoreFocusAfterDismiss(index, hadFocusInside);
    }

    function onClearAll() {
      const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
      const hadFocusInside = Boolean(activeEl && stackRef.value?.contains(activeEl));
      clearToasts();
      isHovered.value = false;
      isTouchExpanded.value = false;
      isFocusWithin.value = false;
      for (const key of Object.keys(heights)) {
        delete heights[Number(key)];
      }
      if (hadFocusInside && previousFocus && previousFocus.isConnected) {
        nextTick(() => {
          previousFocus?.focus();
          previousFocus = null;
        });
      }
    }

    function onDocumentPointerDown(event: PointerEvent) {
      if (!isTouchExpanded.value) {
        return;
      }
      const target = event.target as Node | null;
      if (target && stackRef.value && !stackRef.value.contains(target)) {
        isTouchExpanded.value = false;
        syncPauseState();
      }
    }

    function onMediaChange(event: MediaQueryListEvent) {
      isDesktop.value = event.matches;
    }

    // Watch front toast updates to open popover & announce to screen readers
    watch(
      () => {
        const front = toasts.value[0];
        return front ? `${front.id}:${front.updatedAt}` : '';
      },
      (key, prevKey) => {
        if (key && key !== prevKey) {
          openPopover();
          const front = toasts.value[0];
          if (front) {
            announceToast(front);
          }
        }
      },
      { flush: 'sync' }
    );

    // Clean up state when toasts empty or drop to 1
    watch(
      () => toasts.value.length,
      (len) => {
        if (len > 0) {
          openPopover();
        } else {
          isHovered.value = false;
          isTouchExpanded.value = false;
          isFocusWithin.value = false;
          // Fallback close if transition doesn't fire after-leave (e.g. reduced motion)
          if (hidePopoverFallbackTimer !== null) {
            clearTimeout(hidePopoverFallbackTimer);
          }
          hidePopoverFallbackTimer = setTimeout(() => {
            closePopoverIfEmpty();
          }, 350);
        }

        if (len <= 1) {
          isTouchExpanded.value = false;
          if (!isHovered.value && !isFocusWithin.value) {
            resumeToasts();
          }
        }

        // Prune stale height entries
        const activeIds = new Set(toasts.value.map((t) => t.id));
        for (const key of Object.keys(heights)) {
          const numKey = Number(key);
          if (!activeIds.has(numKey)) {
            delete heights[numKey];
          }
        }
      }
    );

    onMounted(() => {
      if (typeof window !== 'undefined') {
        mediaQuery = window.matchMedia('(min-width: 640px)');
        isDesktop.value = mediaQuery.matches;
        mediaQuery.addEventListener('change', onMediaChange);
        document.addEventListener('pointerdown', onDocumentPointerDown);

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver((entries) => {
            for (const entry of entries) {
              const el = entry.target as HTMLElement;
              const id = Number(el.dataset.toastMeasureId);
              if (!Number.isNaN(id)) {
                measureElement(id, el);
              }
            }
          });
          for (const [, el] of innerElements) {
            resizeObserver.observe(el);
          }
        }
      }

      if (toasts.value.length > 0) {
        openPopover();
      }
    });

    onBeforeUnmount(() => {
      mediaQuery?.removeEventListener('change', onMediaChange);
      if (typeof document !== 'undefined') {
        document.removeEventListener('pointerdown', onDocumentPointerDown);
      }
      resizeObserver?.disconnect();
      resizeObserver = null;
      if (hidePopoverFallbackTimer !== null) {
        clearTimeout(hidePopoverFallbackTimer);
      }
      closePopoverIfEmpty();
    });

    function bgClass(type: ToastType) {
      switch (type) {
        case 'error': return 'bg-neo-accent text-white';
        case 'warning': return 'bg-neo-secondary text-black';
        case 'info': return 'bg-neo-muted text-black';
        case 'success': return 'bg-emerald-500 text-black';
        default: return 'bg-white dark:bg-neo-card-bg text-neo-text';
      }
    }

    return {
      MAX_VISIBLE,
      toasts,
      isPaused,
      isDesktop,
      isExpanded,
      supportsPopover,
      regionRef,
      stackRef,
      stackHeight,
      clearAllStyle,
      politeAnnouncement,
      assertiveAnnouncement,
      cardStyle,
      setInnerRef,
      setCloseBtnRef,
      onPointerEnter,
      onPointerLeave,
      onFocusIn,
      onFocusOut,
      onCardClick,
      toggleExpand,
      dismissToast,
      onClearAll,
      onAfterLeave,
      bgClass,
    };
  },
});
</script>

<style>
/* Unscoped top-layer rules for native popover="manual" + @starting-style */
.arcade-toast-region {
  position: fixed;
  top: max(1rem, var(--safe-area-top));
  right: 1rem;
  bottom: auto;
  left: 1rem;
  width: auto;
  max-width: calc(100vw - 2rem);
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  overflow: visible;
  pointer-events: none;
  z-index: 100;
}

@media (min-width: 640px) {
  .arcade-toast-region {
    top: auto;
    right: 1rem;
    bottom: max(1rem, var(--safe-area-bottom));
    left: auto;
    width: min(24rem, calc(100vw - 2rem));
  }
}

.arcade-toast-region[popover] {
  opacity: 0;
  transition-property: opacity, display, overlay;
  transition-duration: 0.2s;
  transition-timing-function: ease-out;
  transition-behavior: allow-discrete;
}

.arcade-toast-region[popover]:popover-open {
  opacity: 1;

  @starting-style {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .arcade-toast-region[popover] {
    transition-duration: 0.1s;
  }
}
</style>

<style scoped>
.toast-stack {
  transition: height 0.28s cubic-bezier(0.16, 1, 0.3, 1);
}

.toast-card {
  opacity: var(--toast-opacity, 1);
  transform: translate3d(0, var(--toast-y, 0px), 0) scale(var(--toast-scale, 1));
  transition:
    transform 0.3s cubic-bezier(0.16, 1, 0.3, 1),
    opacity 0.25s ease-out,
    height 0.28s cubic-bezier(0.16, 1, 0.3, 1);
  will-change: transform, opacity;
}

.toast-enter-active {
  transition:
    transform 0.3s cubic-bezier(0.16, 1, 0.3, 1),
    opacity 0.25s ease-out;
}

.toast-leave-active {
  transition:
    transform 0.24s ease-in,
    opacity 0.2s ease-in;
  pointer-events: none;
}

.toast-enter-from {
  opacity: 0 !important;
  transform: translate3d(0, var(--toast-enter-y, 24px), 0) scale(0.96) !important;
}

.toast-leave-to {
  opacity: 0 !important;
  transform: translate3d(110%, var(--toast-y, 0px), 0) scale(var(--toast-scale, 1)) !important;
}

.toast-clear-enter-active,
.toast-clear-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.toast-clear-enter-from,
.toast-clear-leave-to {
  opacity: 0;
  transform: translateY(4px);
}

.toast-enter-active .toast-progress,
.toast-leave-active .toast-progress {
  animation: none;
  width: 100%;
}

.toast-progress {
  animation: toast-shrink linear forwards;
}

.toast-progress.is-paused {
  animation-play-state: paused;
}

@keyframes toast-shrink {
  from { width: 100%; }
  to { width: 0%; }
}

@media (prefers-reduced-motion: reduce) {
  .toast-stack {
    transition: none;
  }

  .toast-card {
    transition: opacity 0.1s ease-out;
  }

  .toast-enter-active,
  .toast-leave-active,
  .toast-clear-enter-active,
  .toast-clear-leave-active {
    transition: opacity 0.1s ease-out;
  }

  .toast-enter-from,
  .toast-leave-to {
    transform: translate3d(0, var(--toast-y, 0px), 0) scale(var(--toast-scale, 1)) !important;
  }

  .toast-clear-enter-from,
  .toast-clear-leave-to {
    transform: none;
  }
}
</style>
