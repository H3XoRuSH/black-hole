import { ref } from 'vue';
import type { EscapeRoomData, EscapeRoomGameState, EscapeRoomNode } from '../types/shared.js';
import {
  clearRoomSave,
  getRoomSave,
  loadEscapeRoomData,
  setRoomSave,
  type EscapeRoomSaveData,
} from '../utils/escapeRoomCatalog.js';

export const SOLO_PLAYER_ID = 'solo';

export interface SoloActionResult {
  ok: boolean;
  message?: string;
  solved?: boolean;
  escaped?: boolean;
}

function buildFreshState(roomData: EscapeRoomData): EscapeRoomGameState {
  const firstLocationId = roomData.locations[0]?.id || '';
  return {
    phase: 'playing',
    selectedRoomId: roomData.id,
    roomName: roomData.name,
    roomDescription: roomData.description,
    roomIntro: roomData.intro,
    locations: roomData.locations.map((l) => ({ ...l })),
    nodes: roomData.nodes.map((n) => ({ ...n, solved: false, hintsRevealed: 0 })),
    players: [{ id: SOLO_PLAYER_ID, player: 1, ready: true, name: 'Solo' }],
    winner: '',
    totalMoves: 0,
    wrongAttempts: 0,
    hintsUsed: 0,
    playerNodePaths: { [SOLO_PLAYER_ID]: [] },
    playerInventories: { [SOLO_PLAYER_ID]: [] },
    unlockedNodes: [],
    visitedLocations: firstLocationId ? [firstLocationId] : [],
    discoveredItems: [],
    attemptsPerNode: {},
    solvedNodes: [],
    lastAction: null,
    introAcknowledged: false,
  };
}

function hydrateState(roomData: EscapeRoomData, save: EscapeRoomSaveData): EscapeRoomGameState {
  const state = buildFreshState(roomData);
  const validNodeIds = new Set(state.nodes.map((n) => n.id));
  const validLocIds = new Set(state.locations.map((l) => l.id));

  state.phase = save.phase === 'escaped' ? 'escaped' : 'playing';
  state.winner = state.phase === 'escaped' ? 'You escaped!' : '';
  state.introAcknowledged = !!save.introAcknowledged;
  state.totalMoves = save.totalMoves || 0;
  state.wrongAttempts = save.wrongAttempts || 0;
  state.hintsUsed = save.hintsUsed || 0;
  state.unlockedNodes = (save.unlockedNodes || []).filter((id) => validNodeIds.has(id));
  state.discoveredItems = (save.discoveredItems || []).filter((id) => validNodeIds.has(id));
  state.solvedNodes = (save.solvedNodes || []).filter((id) => validNodeIds.has(id));
  state.attemptsPerNode = { ...(save.attemptsPerNode || {}) };
  state.playerInventories = { [SOLO_PLAYER_ID]: [...(save.inventory || [])] };
  state.playerNodePaths = {
    [SOLO_PLAYER_ID]: (save.nodePath || []).filter((id) => validNodeIds.has(id)),
  };

  const visited = (save.visitedLocations || []).filter((id) => validLocIds.has(id));
  const firstLoc = state.locations[0]?.id;
  if (firstLoc && !visited.includes(firstLoc)) {
    visited.unshift(firstLoc);
  }
  state.visitedLocations = visited;

  for (const node of state.nodes) {
    if (state.solvedNodes.includes(node.id)) {
      node.solved = true;
    }
    const revealed = save.hintsRevealedByNode?.[node.id];
    if (typeof revealed === 'number' && revealed > 0) {
      node.hintsRevealed = Math.min(revealed, node.hints?.length || 0);
    }
  }

  return state;
}

export function useSoloEscapeRoom() {
  const gameState = ref<EscapeRoomGameState>({
    phase: 'playing',
    selectedRoomId: null,
    nodes: [],
    locations: [],
    players: [{ id: SOLO_PLAYER_ID, player: 1, ready: true, name: 'Solo' }],
    winner: '',
    totalMoves: 0,
    wrongAttempts: 0,
    hintsUsed: 0,
    playerNodePaths: { [SOLO_PLAYER_ID]: [] },
    playerInventories: { [SOLO_PLAYER_ID]: [] },
    unlockedNodes: [],
    visitedLocations: [],
    discoveredItems: [],
    attemptsPerNode: {},
    solvedNodes: [],
    lastAction: null,
    introAcknowledged: false,
  });

  const selectedLocationId = ref('');
  const isLoading = ref(true);
  const loadError = ref('');
  let currentRoomData: EscapeRoomData | null = null;

  function persist() {
    const state = gameState.value;
    if (!state.selectedRoomId) return;
    const hintsRevealedByNode: Record<string, number> = {};
    for (const node of state.nodes) {
      if (node.hintsRevealed && node.hintsRevealed > 0) {
        hintsRevealedByNode[node.id] = node.hintsRevealed;
      }
    }
    const save: EscapeRoomSaveData = {
      roomId: state.selectedRoomId,
      phase: state.phase,
      introAcknowledged: !!state.introAcknowledged,
      selectedLocationId: selectedLocationId.value || state.locations[0]?.id || '',
      nodePath: [...(state.playerNodePaths[SOLO_PLAYER_ID] || [])],
      inventory: [...(state.playerInventories[SOLO_PLAYER_ID] || [])],
      unlockedNodes: [...state.unlockedNodes],
      visitedLocations: [...state.visitedLocations],
      discoveredItems: [...state.discoveredItems],
      solvedNodes: [...state.solvedNodes],
      hintsRevealedByNode,
      attemptsPerNode: { ...state.attemptsPerNode },
      wrongAttempts: state.wrongAttempts,
      hintsUsed: state.hintsUsed,
      totalMoves: state.totalMoves,
      updatedAt: Date.now(),
    };
    setRoomSave(save);
  }

  function findNode(nodeId: string): EscapeRoomNode | undefined {
    return gameState.value.nodes.find((n) => n.id === nodeId);
  }

  async function loadRoom(roomId: string): Promise<boolean> {
    isLoading.value = true;
    loadError.value = '';
    try {
      const data = await loadEscapeRoomData(roomId);
      if (!data) {
        loadError.value = 'Escape room not found.';
        isLoading.value = false;
        return false;
      }
      currentRoomData = data;
      const saved = getRoomSave(roomId);
      if (saved) {
        gameState.value = hydrateState(data, saved);
        const validLoc = data.locations.some((l) => l.id === saved.selectedLocationId);
        selectedLocationId.value = validLoc ? saved.selectedLocationId : (data.locations[0]?.id || '');
      } else {
        gameState.value = buildFreshState(data);
        selectedLocationId.value = data.locations[0]?.id || '';
      }
      isLoading.value = false;
      return true;
    } catch {
      loadError.value = 'Failed to load escape room.';
      isLoading.value = false;
      return false;
    }
  }

  function restartRoom(): void {
    if (!currentRoomData) return;
    clearRoomSave(currentRoomData.id);
    gameState.value = buildFreshState(currentRoomData);
    selectedLocationId.value = currentRoomData.locations[0]?.id || '';
  }

  function beginGame(): SoloActionResult {
    if (gameState.value.phase === 'escaped') return { ok: false };
    gameState.value.introAcknowledged = true;
    persist();
    return { ok: true };
  }

  function selectLocation(locId: string): SoloActionResult {
    if (!gameState.value.locations.some((l) => l.id === locId)) {
      return { ok: false, message: 'Location not found.' };
    }
    selectedLocationId.value = locId;
    if (!gameState.value.visitedLocations.includes(locId)) {
      gameState.value.visitedLocations = [...gameState.value.visitedLocations, locId];
    }
    gameState.value.playerNodePaths[SOLO_PLAYER_ID] = [];
    persist();
    return { ok: true };
  }

  function navigateToNode(nodeId: string | null): SoloActionResult {
    const state = gameState.value;
    if (nodeId === null) {
      state.playerNodePaths[SOLO_PLAYER_ID] = [];
      persist();
      return { ok: true };
    }
    const node = findNode(nodeId);
    if (!node) return { ok: false, message: 'Node not found.' };

    const path = state.playerNodePaths[SOLO_PLAYER_ID] || [];
    const parentId = path.length > 0 ? path[path.length - 1] : null;
    const isChild = parentId ? node.parentId === parentId : node.parentId === null;
    if (!isChild) {
      return { ok: false, message: 'Cannot navigate to that node from here.' };
    }

    state.playerNodePaths[SOLO_PLAYER_ID] = [...path, nodeId];
    if (!state.visitedLocations.includes(node.locationId)) {
      state.visitedLocations = [...state.visitedLocations, node.locationId];
    }
    persist();
    return { ok: true };
  }

  function navigateBreadcrumb(nodeId: string | null): SoloActionResult {
    const state = gameState.value;
    if (nodeId === null) {
      state.playerNodePaths[SOLO_PLAYER_ID] = [];
      persist();
      return { ok: true };
    }
    const path = state.playerNodePaths[SOLO_PLAYER_ID] || [];
    const idx = path.indexOf(nodeId);
    if (idx === -1) return { ok: false, message: 'Node not in path.' };
    state.playerNodePaths[SOLO_PLAYER_ID] = path.slice(0, idx + 1);
    persist();
    return { ok: true };
  }

  function jumpToNode(nodeId: string): SoloActionResult {
    const state = gameState.value;
    const node = findNode(nodeId);
    if (!node) return { ok: false, message: 'Node not found.' };

    const path: string[] = [];
    let current: EscapeRoomNode | undefined = node;
    while (current) {
      path.unshift(current.id);
      current = current.parentId ? findNode(current.parentId) : undefined;
    }

    for (let i = 0; i < path.length - 1; i++) {
      const ancestor = findNode(path[i]);
      if (!ancestor) return { ok: false };
      if (ancestor.type === 'puzzle' && !ancestor.solved) {
        return { ok: false, message: `Solve ${ancestor.label} first.` };
      }
      if (ancestor.type === 'locked' && !state.unlockedNodes.includes(ancestor.id)) {
        return { ok: false, message: `Unlock ${ancestor.label} first.` };
      }
    }

    state.playerNodePaths[SOLO_PLAYER_ID] = path;
    if (!state.visitedLocations.includes(node.locationId)) {
      state.visitedLocations = [...state.visitedLocations, node.locationId];
    }
    persist();
    return { ok: true };
  }

  function interactItem(nodeId: string): SoloActionResult {
    const state = gameState.value;
    const node = findNode(nodeId);
    if (!node || node.type !== 'item' || !node.rewardItem) {
      return { ok: false, message: 'Cannot pick up this item.' };
    }
    if (state.discoveredItems.includes(nodeId)) {
      return { ok: false, message: 'Already picked up.' };
    }
    const inv = state.playerInventories[SOLO_PLAYER_ID] || [];
    state.playerInventories[SOLO_PLAYER_ID] = [...inv, node.rewardItem];
    state.discoveredItems = [...state.discoveredItems, nodeId];
    state.totalMoves++;
    persist();
    return { ok: true };
  }

  function useItem(nodeId: string): SoloActionResult {
    const state = gameState.value;
    const node = findNode(nodeId);
    if (!node || node.type !== 'locked' || !node.lockedByItem) {
      return { ok: false, message: 'Not a locked object.' };
    }
    if (state.unlockedNodes.includes(nodeId)) {
      return { ok: false, message: 'Already unlocked.' };
    }
    const inv = [...(state.playerInventories[SOLO_PLAYER_ID] || [])];
    const idx = inv.indexOf(node.lockedByItem);
    if (idx === -1) {
      return { ok: false, message: 'You need the right item to unlock this.' };
    }
    inv.splice(idx, 1);
    state.playerInventories[SOLO_PLAYER_ID] = inv;
    state.unlockedNodes = [...state.unlockedNodes, nodeId];
    state.totalMoves++;
    persist();
    return { ok: true };
  }

  function submitAnswer(nodeId: string, rawAnswer: string): SoloActionResult {
    const state = gameState.value;
    const node = findNode(nodeId);
    if (!node || node.type !== 'puzzle' || node.solved) {
      return { ok: false, message: 'Puzzle unavailable.' };
    }
    const trimmed = rawAnswer.trim().toLowerCase();
    if (!trimmed) return { ok: false, message: 'Please enter an answer.' };
    const normalized = trimmed.replace(/\s+/g, '');
    const expected = (node.answer || '').trim().toLowerCase().replace(/\s+/g, '');

    state.totalMoves++;
    state.attemptsPerNode = {
      ...state.attemptsPerNode,
      [nodeId]: (state.attemptsPerNode[nodeId] || 0) + 1,
    };

    if (normalized === expected) {
      node.solved = true;
      state.solvedNodes = [...state.solvedNodes, nodeId];
      const allSolved = state.nodes
        .filter((n) => n.type === 'puzzle')
        .every((n) => n.solved);
      if (allSolved) {
        state.phase = 'escaped';
        state.winner = 'You escaped!';
      }
      persist();
      return { ok: true, solved: true, escaped: allSolved };
    }

    state.wrongAttempts++;
    persist();
    return { ok: false, solved: false, message: 'Incorrect answer. Try again!' };
  }

  function requestHint(nodeId: string): SoloActionResult {
    const state = gameState.value;
    const node = findNode(nodeId);
    if (!node || node.type !== 'puzzle' || node.solved) {
      return { ok: false, message: 'No hints available.' };
    }
    const revealed = node.hintsRevealed || 0;
    if (revealed >= (node.hints?.length || 0)) {
      return { ok: false, message: 'No more hints for this puzzle.' };
    }
    node.hintsRevealed = revealed + 1;
    state.hintsUsed++;
    persist();
    return { ok: true };
  }

  return {
    gameState,
    selectedLocationId,
    isLoading,
    loadError,
    loadRoom,
    restartRoom,
    beginGame,
    selectLocation,
    navigateToNode,
    navigateBreadcrumb,
    jumpToNode,
    interactItem,
    useItem,
    submitAnswer,
    requestHint,
  };
}
