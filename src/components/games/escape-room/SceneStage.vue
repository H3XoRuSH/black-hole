<template>
  <div class="w-full space-y-2.5 select-none">
    <!-- Top Location Header + Scan Toggle -->
    <div class="flex items-center justify-between gap-2 bg-[#14171c] text-stone-100 border-2 border-black px-3 py-2 shadow-[3px_3px_0_#000]">
      <div class="flex items-center gap-2 min-w-0">
        <span class="w-2 h-2 rounded-full bg-amber-400 shrink-0 animate-pulse"></span>
        <h2 class="text-xs sm:text-sm font-black uppercase tracking-[0.16em] truncate text-amber-300">
          {{ location.name }}
        </h2>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          @click="toggleRevealHotspots"
          class="px-2.5 py-1 text-[10px] sm:text-xs font-mono font-black uppercase tracking-wider border border-stone-600 cursor-pointer transition-colors flex items-center gap-1.5 touch-manipulation"
          :class="revealHotspots ? 'bg-amber-400 text-black border-black' : 'bg-stone-900 text-stone-300 hover:text-amber-300 hover:border-amber-400/60'"
          :aria-pressed="revealHotspots"
          title="Highlight interactive objects in the room"
        >
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
          <span>{{ revealHotspots ? 'Spots On' : 'Scan Room' }}</span>
        </button>
      </div>
    </div>

    <!-- 16:9 Interactive Point-and-Click Stage -->
    <div
      class="relative w-full aspect-[16/9] bg-[#0e1116] border-2 border-black shadow-[4px_4px_0_#000] overflow-hidden group"
    >
      <!-- Painted Scene Background -->
      <img
        v-if="sceneUrl"
        :src="sceneUrl"
        :alt="location.name"
        class="w-full h-full object-cover pointer-events-none select-none transition-transform duration-500"
        draggable="false"
      />
      <!-- Crisp fallback backdrop if no image -->
      <div
        v-else
        class="w-full h-full bg-gradient-to-b from-slate-900 via-slate-800 to-stone-950 flex items-center justify-center"
      >
        <span class="text-xs font-mono uppercase tracking-widest text-stone-500">{{ location.name }}</span>
      </div>

      <!-- Subtle Rusty Lake Vignette -->
      <div
        class="pointer-events-none absolute inset-0 shadow-[inset_0_0_50px_rgba(0,0,0,0.75)]"
        aria-hidden="true"
      ></div>

      <!-- Clickable Interactive Hotspots -->
      <button
        v-for="spot in resolvedHotspots"
        :key="spot.nodeId"
        type="button"
        @click="onHotspotClick(spot)"
        @mouseenter="hoveredId = spot.nodeId"
        @mouseleave="hoveredId = null"
        :style="{
          left: `${spot.x}%`,
          top: `${spot.y}%`,
          width: `${spot.w}%`,
          height: `${spot.h}%`,
        }"
        class="absolute cursor-pointer transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 touch-manipulation group/spot"
        :class="hotspotClass(spot)"
        :aria-label="spot.canEnterRoom && spot.leadsToLabel ? spot.leadsToLabel : spot.displayLabel"
      >
        <!-- Subtle corner brackets when hovered, revealed, or ready to unlock -->
        <span
          v-if="revealHotspots || hoveredId === spot.nodeId || spot.canQuickUnlock || spot.canEnterRoom || spot.hasMetaReady"
          class="pointer-events-none absolute inset-0 border-2 transition-opacity duration-150"
          :class="bracketClass(spot)"
        ></span>

        <!-- Status indicator badge (top-right corner of object) -->
        <span
          v-if="spot.canEnterRoom"
          class="pointer-events-none absolute top-1.5 right-1.5 px-2 py-0.5 bg-emerald-500 text-black border border-black text-[10px] sm:text-xs font-mono font-black uppercase tracking-wider shadow-[2px_2px_0_#000] animate-pulse"
        >
          {{ spot.leadsToLabel || 'Enter →' }}
        </span>
        <span
          v-else-if="spot.canQuickUnlock"
          class="pointer-events-none absolute top-1.5 right-1.5 px-2 py-0.5 bg-amber-400 text-black border border-black text-[10px] font-mono font-black uppercase tracking-wider shadow-[2px_2px_0_#000] animate-bounce"
        >
          Use Item
        </span>
        <span
          v-else-if="spot.hasMetaReady"
          class="pointer-events-none absolute top-1.5 right-1.5 w-6 h-6 bg-amber-400 text-black border border-black flex items-center justify-center text-xs font-black shadow-[2px_2px_0_#000] animate-pulse"
        >
          ★
        </span>
        <span
          v-else-if="spot.isLocked"
          class="pointer-events-none absolute top-1.5 right-1.5 w-6 h-6 bg-stone-950/90 text-rose-400 border border-rose-500/60 flex items-center justify-center shadow-md"
          title="Locked"
        >
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </span>
        <span
          v-else-if="spot.isComplete"
          class="pointer-events-none absolute top-1.5 right-1.5 w-6 h-6 bg-emerald-600 text-white border border-black flex items-center justify-center shadow-md"
          title="Solved"
        >
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </span>
        <span
          v-else-if="revealHotspots"
          class="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-amber-400/90 ring-4 ring-amber-400/30 animate-ping"
        ></span>

        <!-- Floating Rusty Lake label pill -->
        <span
          class="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 max-w-[95%] truncate px-2 py-0.5 bg-stone-950/90 text-amber-100 border border-amber-400/50 text-[10px] sm:text-xs font-mono font-bold tracking-wide shadow-md transition-opacity duration-150"
          :class="(revealHotspots || hoveredId === spot.nodeId || spot.canEnterRoom || spot.canQuickUnlock) ? 'opacity-100' : 'opacity-0 sm:group-hover/spot:opacity-100'"
        >
          {{ spot.displayLabel }}
        </span>
      </button>

      <!-- Left/Right Room Transition Arrows (Rusty Lake style) -->
      <button
        v-if="prevLocation"
        type="button"
        @click="$emit('select-location', prevLocation.id)"
        class="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-9 h-12 bg-stone-950/80 hover:bg-amber-400 text-amber-200 hover:text-black border-2 border-black flex items-center justify-center cursor-pointer transition-colors touch-manipulation shadow-lg"
        :title="`Back to ${prevLocation.name}`"
        :aria-label="`Go to ${prevLocation.name}`"
      >
        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <button
        v-if="nextLocation"
        type="button"
        @click="$emit('select-location', nextLocation.id)"
        class="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-9 h-12 bg-stone-950/80 hover:bg-amber-400 text-amber-200 hover:text-black border-2 border-black flex items-center justify-center cursor-pointer transition-colors touch-manipulation shadow-lg"
        :title="`Go to ${nextLocation.name}`"
        :aria-label="`Go to ${nextLocation.name}`"
      >
        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>

    <!-- Short Atmospheric One-Line Caption -->
    <p class="text-xs sm:text-sm text-neo-text/75 font-bold px-1 leading-snug">
      <span v-if="equippedItem" class="text-neo-accent font-black">
        Equipped: {{ getItemLabel(equippedItem) }} — tap the matching lock in the room.
      </span>
      <span v-else-if="hoveredSpot?.canEnterRoom && hoveredSpot.leadsToLabel">
        {{ hoveredSpot.leadsToLabel }}
      </span>
      <span v-else-if="hoveredSpot">
        Inspect <strong class="text-neo-text">{{ hoveredSpot.displayLabel }}</strong>
      </span>
      <span v-else>
        {{ shortDescription }}
      </span>
    </p>

    <!-- Rusty Lake Docked Inventory Tray -->
    <div class="bg-[#14171c] border-2 border-black p-2 shadow-[3px_3px_0_#000]">
      <div class="flex items-center justify-between mb-1.5 px-0.5">
        <span class="text-[10px] font-mono font-black uppercase tracking-[0.2em] text-stone-400">
          Inventory
        </span>
        <button
          v-if="equippedItem"
          type="button"
          @click="$emit('equip-item', null)"
          class="text-[10px] font-mono uppercase text-amber-400 hover:text-amber-300 cursor-pointer"
        >
          Put away
        </button>
        <span v-else class="text-[10px] font-mono text-stone-500">
          {{ inventory.length ? 'Tap item to use on scene' : 'Empty' }}
        </span>
      </div>
      <div class="grid grid-cols-4 gap-2">
        <button
          v-for="slotIdx in 4"
          :key="slotIdx"
          type="button"
          :disabled="!inventory[slotIdx - 1]"
          @click="toggleEquip(inventory[slotIdx - 1])"
          class="h-14 border-2 flex flex-col items-center justify-center px-1.5 transition-all touch-manipulation"
          :class="inventorySlotClass(inventory[slotIdx - 1])"
        >
          <template v-if="inventory[slotIdx - 1]">
            <svg class="w-5 h-5 mb-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path
                v-if="inventory[slotIdx - 1].includes('badge') || inventory[slotIdx - 1].includes('card') || inventory[slotIdx - 1].includes('key')"
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z"
              />
              <path
                v-else
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
              />
            </svg>
            <span class="text-[9px] sm:text-[10px] font-mono font-bold leading-tight text-center line-clamp-1 w-full">
              {{ getItemLabel(inventory[slotIdx - 1]) }}
            </span>
          </template>
          <span v-else class="w-1.5 h-1.5 rounded-full bg-stone-700"></span>
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, PropType, ref, computed } from 'vue';
import type { EscapeRoomHotspot, EscapeRoomLocation, EscapeRoomNode } from '../../../types/shared.js';
import { getSceneImage } from '../../../utils/escapeRoomImages.js';
import { useAudioTones } from '../../../composables/useAudioTones.js';

interface ResolvedHotspot extends EscapeRoomHotspot {
  node: EscapeRoomNode | undefined;
  activeLockNodeId: string | null;
  displayLabel: string;
  isLocked: boolean;
  isComplete: boolean;
  canQuickUnlock: boolean;
  canEnterRoom: boolean;
  hasMetaReady: boolean;
}

export default defineComponent({
  name: 'SceneStage',
  props: {
    location: {
      type: Object as PropType<EscapeRoomLocation>,
      required: true,
    },
    locations: {
      type: Array as PropType<EscapeRoomLocation[]>,
      required: true,
    },
    accessibleLocationIds: {
      type: Array as PropType<string[]>,
      required: true,
    },
    nodes: {
      type: Array as PropType<EscapeRoomNode[]>,
      required: true,
    },
    unlockedNodes: {
      type: Array as PropType<string[]>,
      required: true,
    },
    discoveredItems: {
      type: Array as PropType<string[]>,
      required: true,
    },
    inventory: {
      type: Array as PropType<string[]>,
      required: true,
    },
    equippedItem: {
      type: String as PropType<string | null>,
      default: null,
    },
    getItemLabel: {
      type: Function as PropType<(id: string) => string>,
      required: true,
    },
  },
  emits: ['inspect-node', 'use-item-on-node', 'select-location', 'equip-item'],
  setup(props, { emit }) {
    const hoveredId = ref<string | null>(null);
    const revealHotspots = ref(false);
    const { playClick } = useAudioTones();

    const sceneUrl = computed(() =>
      props.location.sceneImage ? getSceneImage(props.location.sceneImage) : undefined
    );

    const shortDescription = computed(() => {
      const firstSentence = props.location.description.split(/(?<=[.!?])\s+/)[0];
      return firstSentence || props.location.description;
    });

    function findNode(id: string): EscapeRoomNode | undefined {
      return props.nodes.find((n) => n.id === id);
    }

    const hotspotNodeIds = computed(() =>
      new Set((props.location.hotspots || []).map((h) => h.nodeId))
    );

    function isBlockedByAncestor(node: EscapeRoomNode | undefined): boolean {
      let cur = node?.parentId ? findNode(node.parentId) : undefined;
      const visited = new Set<string>();
      while (cur && !visited.has(cur.id)) {
        visited.add(cur.id);
        if (cur.type === 'puzzle' && !cur.solved) return true;
        if (cur.type === 'locked' && cur.lockedByItem && !props.unlockedNodes.includes(cur.id)) return true;
        cur = cur.parentId ? findNode(cur.parentId) : undefined;
      }
      return false;
    }

    function isSubtreeComplete(node: EscapeRoomNode | undefined): boolean {
      if (!node) return false;
      if (node.type === 'locked' && node.lockedByItem && !props.unlockedNodes.includes(node.id)) {
        return false;
      }
      if (node.type === 'puzzle' && !node.solved) return false;
      if (node.type === 'item' && !props.discoveredItems.includes(node.id)) return false;
      const children = (node.children || [])
        .map((cid) => findNode(cid))
        .filter((c): c is EscapeRoomNode => !!c && !hotspotNodeIds.value.has(c.id));
      if (children.length === 0) {
        return node.type === 'puzzle' ? !!node.solved : node.type === 'item' ? props.discoveredItems.includes(node.id) : false;
      }
      const actionable = collectActionable(node);
      return actionable.length > 0 && actionable.every((n) =>
        (n.type === 'puzzle' && !!n.solved)
        || (n.type === 'item' && props.discoveredItems.includes(n.id))
        || (n.type === 'locked' && props.unlockedNodes.includes(n.id))
      );
    }

    function collectActionable(root: EscapeRoomNode): EscapeRoomNode[] {
      const result: EscapeRoomNode[] = [];
      const stack: EscapeRoomNode[] = [root];
      const visited = new Set<string>();
      while (stack.length > 0) {
        const cur = stack.pop()!;
        if (visited.has(cur.id)) continue;
        visited.add(cur.id);
        if (cur.type === 'puzzle' || cur.type === 'item' || cur.type === 'locked') {
          result.push(cur);
        }
        for (const cid of cur.children || []) {
          if (hotspotNodeIds.value.has(cid)) continue;
          const child = findNode(cid);
          if (child) stack.push(child);
        }
      }
      return result;
    }

    function hasMetaUnresolved(root: EscapeRoomNode | undefined): boolean {
      if (!root) return false;
      const stack: EscapeRoomNode[] = [root];
      const visited = new Set<string>();
      while (stack.length > 0) {
        const cur = stack.pop()!;
        if (visited.has(cur.id)) continue;
        visited.add(cur.id);
        if (cur.isMeta && !cur.solved) {
          const parent = cur.parentId ? findNode(cur.parentId) : null;
          if (!parent || parent.type !== 'puzzle' || parent.solved) return true;
        }
        for (const cid of cur.children || []) {
          if (hotspotNodeIds.value.has(cid)) continue;
          const child = findNode(cid);
          if (child) stack.push(child);
        }
      }
      return false;
    }

    function findActiveLock(root: EscapeRoomNode | undefined): EscapeRoomNode | null {
      let cur = root;
      const visited = new Set<string>();
      while (cur && !visited.has(cur.id)) {
        visited.add(cur.id);
        if (cur.type !== 'locked') return null;
        if (cur.lockedByItem && !props.unlockedNodes.includes(cur.id)) {
          return cur;
        }
        const nextLocked = (cur.children || [])
          .map((cid) => findNode(cid))
          .find((child) => child?.type === 'locked');
        cur = nextLocked;
      }
      return null;
    }

    const resolvedHotspots = computed<ResolvedHotspot[]>(() => {
      const spots = props.location.hotspots || [];
      return spots.map((spot) => {
        const node = findNode(spot.nodeId);
        const activeLock = findActiveLock(node);
        const isLocked = !!activeLock || isBlockedByAncestor(node);
        const exitReady = !spot.requiresSolvedPuzzleId || !!findNode(spot.requiresSolvedPuzzleId)?.solved;
        const isComplete = !isLocked && exitReady && isSubtreeComplete(node);
        const isDoorOpen = !!(spot.leadsToLocationId && node && isComplete);
        const canQuickUnlock = !!(activeLock && props.equippedItem && activeLock.lockedByItem === props.equippedItem);
        const hasMetaReady = !isLocked && hasMetaUnresolved(node);
        return {
          ...spot,
          node,
          activeLockNodeId: activeLock?.id || null,
          displayLabel: spot.label || node?.label || spot.nodeId,
          isLocked,
          isComplete,
          canQuickUnlock,
          canEnterRoom: isDoorOpen,
          hasMetaReady,
        };
      });
    });

    const hoveredSpot = computed(() =>
      resolvedHotspots.value.find((s) => s.nodeId === hoveredId.value) || null
    );

    const accessibleLocations = computed(() =>
      props.locations.filter((l, idx) => idx === 0 || props.accessibleLocationIds.includes(l.id))
    );

    const currentAccessibleIdx = computed(() =>
      accessibleLocations.value.findIndex((l) => l.id === props.location.id)
    );

    const prevLocation = computed(() =>
      currentAccessibleIdx.value > 0 ? accessibleLocations.value[currentAccessibleIdx.value - 1] : null
    );

    const nextLocation = computed(() =>
      currentAccessibleIdx.value >= 0 && currentAccessibleIdx.value < accessibleLocations.value.length - 1
        ? accessibleLocations.value[currentAccessibleIdx.value + 1]
        : null
    );

    function toggleRevealHotspots() {
      playClick();
      revealHotspots.value = !revealHotspots.value;
    }

    function toggleEquip(itemId: string | undefined) {
      if (!itemId) return;
      playClick();
      emit('equip-item', props.equippedItem === itemId ? null : itemId);
    }

    function onHotspotClick(spot: ResolvedHotspot) {
      playClick();
      if (spot.canQuickUnlock && spot.activeLockNodeId) {
        emit('use-item-on-node', spot.activeLockNodeId);
        return;
      }
      if (spot.canEnterRoom && spot.leadsToLocationId) {
        emit('select-location', spot.leadsToLocationId);
        return;
      }
      emit('inspect-node', spot.nodeId);
    }

    function hotspotClass(spot: ResolvedHotspot): string {
      if (spot.canQuickUnlock) return 'bg-amber-400/20';
      if (spot.canEnterRoom) return 'bg-emerald-400/15 hover:bg-emerald-400/25';
      if (revealHotspots.value) return 'bg-amber-300/10 hover:bg-amber-300/20';
      return 'hover:bg-amber-200/12';
    }

    function bracketClass(spot: ResolvedHotspot): string {
      if (spot.canQuickUnlock) return 'border-amber-400 shadow-[inset_0_0_20px_rgba(251,191,36,0.35)]';
      if (spot.canEnterRoom) return 'border-emerald-400 shadow-[inset_0_0_20px_rgba(52,211,153,0.35)]';
      if (spot.hasMetaReady) return 'border-amber-400 border-dashed';
      if (spot.isLocked) return 'border-rose-400/80 border-dashed';
      return 'border-amber-300/80 border-dashed';
    }

    function inventorySlotClass(itemId: string | undefined): string {
      if (!itemId) {
        return 'bg-stone-950/70 border-stone-800 cursor-default';
      }
      if (props.equippedItem === itemId) {
        return 'bg-amber-400 text-black border-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.5)] cursor-pointer scale-[1.02]';
      }
      return 'bg-stone-900 hover:bg-stone-800 text-amber-100 border-stone-600 hover:border-amber-400/70 cursor-pointer';
    }

    return {
      hoveredId,
      hoveredSpot,
      revealHotspots,
      sceneUrl,
      shortDescription,
      resolvedHotspots,
      prevLocation,
      nextLocation,
      toggleRevealHotspots,
      toggleEquip,
      onHotspotClick,
      hotspotClass,
      bracketClass,
      inventorySlotClass,
    };
  },
});
</script>
