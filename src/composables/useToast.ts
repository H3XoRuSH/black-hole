import { ref } from 'vue';

export type ToastType = 'error' | 'warning' | 'info' | 'success';

export interface Toast {
  id: number;
  message: string;
  type: ToastType;
  duration: number;
  createdAt: number;
  updatedAt: number;
  count: number;
}

interface TimerEntry {
  timerId: ReturnType<typeof setTimeout> | null;
  remaining: number;
  startedAt: number | null;
}

const MAX_TOASTS = 5;

const toasts = ref<Toast[]>([]);
const isPaused = ref(false);
const timers = new Map<number, TimerEntry>();
let nextId = 0;

function clearTimer(id: number) {
  const entry = timers.get(id);
  if (entry?.timerId !== null && entry?.timerId !== undefined) {
    clearTimeout(entry.timerId);
  }
  timers.delete(id);
}

function scheduleTimer(id: number, delay: number) {
  clearTimer(id);
  if (delay <= 0) {
    return;
  }

  if (isPaused.value) {
    timers.set(id, { timerId: null, remaining: delay, startedAt: null });
    return;
  }

  const timerId = setTimeout(() => {
    removeToast(id);
  }, delay);

  timers.set(id, { timerId, remaining: delay, startedAt: Date.now() });
}

function removeToast(id: number) {
  clearTimer(id);
  toasts.value = toasts.value.filter((t) => t.id !== id);
  if (toasts.value.length === 0) {
    isPaused.value = false;
  }
}

function clearToasts() {
  for (const id of [...timers.keys()]) {
    clearTimer(id);
  }
  toasts.value = [];
  isPaused.value = false;
}

function pauseToasts() {
  if (isPaused.value) {
    return;
  }
  isPaused.value = true;
  const now = Date.now();
  for (const entry of timers.values()) {
    if (entry.timerId !== null) {
      clearTimeout(entry.timerId);
      const elapsed = entry.startedAt !== null ? now - entry.startedAt : 0;
      entry.remaining = Math.max(0, entry.remaining - elapsed);
      entry.timerId = null;
      entry.startedAt = null;
    }
  }
}

function resumeToasts() {
  if (!isPaused.value) {
    return;
  }
  isPaused.value = false;
  const entries = [...timers.entries()];
  for (const [id, entry] of entries) {
    if (entry.remaining <= 0) {
      removeToast(id);
    } else {
      scheduleTimer(id, entry.remaining);
    }
  }
}

export function useToast() {
  function showToast(message: string, type: ToastType = 'error', duration = 3000) {
    const now = Date.now();
    const existingIndex = toasts.value.findIndex(
      (t) => t.message === message && t.type === type
    );

    if (existingIndex !== -1) {
      const existing = toasts.value[existingIndex];
      const updated: Toast = {
        ...existing,
        duration,
        updatedAt: now,
        count: existing.count + 1,
      };
      const rest = toasts.value.filter((t) => t.id !== existing.id);
      toasts.value = [updated, ...rest];
      scheduleTimer(updated.id, duration);
      return updated.id;
    }

    const id = nextId++;
    const toast: Toast = {
      id,
      message,
      type,
      duration,
      createdAt: now,
      updatedAt: now,
      count: 1,
    };

    const next = [toast, ...toasts.value];
    while (next.length > MAX_TOASTS) {
      const evicted = next.pop();
      if (evicted) {
        clearTimer(evicted.id);
      }
    }

    toasts.value = next;
    scheduleTimer(id, duration);
    return id;
  }

  return {
    toasts,
    isPaused,
    showToast,
    removeToast,
    clearToasts,
    pauseToasts,
    resumeToasts,
  };
}
