import type { EscapeRoomData } from '../types/shared.js';

export interface EscapeRoomCatalogEntry {
  id: string;
  name: string;
  description: string;
  difficulty: EscapeRoomData['difficulty'];
  puzzleCount: number;
  hasScenes?: boolean;
  hidden?: boolean;
}

export interface EscapeRoomSaveData {
  roomId: string;
  phase: 'playing' | 'escaped';
  introAcknowledged: boolean;
  selectedLocationId: string;
  nodePath: string[];
  inventory: string[];
  unlockedNodes: string[];
  visitedLocations: string[];
  discoveredItems: string[];
  solvedNodes: string[];
  hintsRevealedByNode: Record<string, number>;
  attemptsPerNode: Record<string, number>;
  wrongAttempts: number;
  hintsUsed: number;
  totalMoves: number;
  updatedAt: number;
}

export const ESCAPE_ROOM_CATALOG: EscapeRoomCatalogEntry[] = [
  {
    id: 'abandoned-lab',
    name: 'The Abandoned Lab',
    description: 'A research facility sealed in emergency lockdown. Follow Dr. Harrison\'s trail across three chambers to reach the exit.',
    difficulty: 'easy',
    puzzleCount: 8,
    hasScenes: true,
  },
  {
    id: 'cockroach-nest',
    name: 'The Cockroach Nest',
    description: 'An apartment completely overrun by a massive cockroach infestation. Solve the swarm\'s puzzles to find your way out.',
    difficulty: 'very-easy',
    puzzleCount: 8,
    hidden: true,
  },
  {
    id: 'the-bloodline',
    name: 'The Bloodline',
    description: 'An ancestral crypt steeped in crimson lineage. Uncover the family\'s secrets to break the seal.',
    difficulty: 'very-easy',
    puzzleCount: 7,
    hasScenes: true,
  },
  {
    id: 'pharaohs-tomb',
    name: 'The Pharaoh\'s Rest',
    description: 'Sealed inside an ancient desert tomb. Decode hieroglyphic riddles and royal chambers before the air runs thin.',
    difficulty: 'easy',
    puzzleCount: 12,
    hidden: true,
  },
  {
    id: 'cinnabar-lab',
    name: 'The Cinnabar Lab',
    description: 'An abandoned island genetics laboratory filled with coded terminals and elemental charts.',
    difficulty: 'medium',
    puzzleCount: 8,
    hidden: true,
  },
  {
    id: 'room-69420',
    name: 'Room 69420',
    description: 'A haunted hotel room where the messages on the walls are trying to warn you.',
    difficulty: 'medium',
    puzzleCount: 12,
    hidden: true,
  },
  {
    id: 'house-that-draws-itself',
    name: 'The House That Draws Itself',
    description: 'An impossible blueprint house whose corridors shift around spatial riddles and acoustic locks.',
    difficulty: 'hard',
    puzzleCount: 12,
    hasScenes: true,
  },
  {
    id: 'magician-alibi',
    name: 'The Magician\'s Alibi',
    description: 'Backstage after a deadly illusion. Piece together ciphers, ledgers, and hidden compartments to prove what really happened.',
    difficulty: 'hard',
    puzzleCount: 12,
    hasScenes: true,
  },
  {
    id: 'the-meridian-engine',
    name: 'The Meridian Engine',
    description: 'A mathematical observatory built around a machine that bends space. Align its mechanisms before countdown hits zero.',
    difficulty: 'extreme',
    puzzleCount: 13,
    hidden: true,
  },
  {
    id: 'the-blackwood-masquerade',
    name: 'The Blackwood Masquerade',
    description: 'A manor frozen at midnight after a poisoning. Crack classical ciphers and suspect dossiers to uncover the killer.',
    difficulty: 'extreme',
    puzzleCount: 12,
    hasScenes: true,
  },
  {
    id: 'the-midnight-express',
    name: 'The Midnight Express',
    description: 'You wake on an empty night train with a ticket dated tomorrow. Reconstruct four passengers’ last movements before the train reaches a station that doesn’t exist.',
    difficulty: 'medium',
    puzzleCount: 9,
    hasScenes: true,
  },
];

const ROOM_LOADERS: Record<string, () => Promise<{ default: EscapeRoomData }>> = {
  'the-midnight-express': () => import('../../server/data/escape-rooms/the-midnight-express.js'),
  'abandoned-lab': () => import('../../server/data/escape-rooms/abandoned-lab.js'),
  'cinnabar-lab': () => import('../../server/data/escape-rooms/cinnabar-lab.js'),
  'cockroach-nest': () => import('../../server/data/escape-rooms/cockroach-nest.js'),
  'house-that-draws-itself': () => import('../../server/data/escape-rooms/house-that-draws-itself.js'),
  'magician-alibi': () => import('../../server/data/escape-rooms/magician-alibi.js'),
  'pharaohs-tomb': () => import('../../server/data/escape-rooms/pharaohs-tomb.js'),
  'room-69420': () => import('../../server/data/escape-rooms/room-69420.js'),
  'the-bloodline': () => import('../../server/data/escape-rooms/the-bloodline.js'),
  'the-meridian-engine': () => import('../../server/data/escape-rooms/the-meridian-engine.js'),
  'the-blackwood-masquerade': () => import('../../server/data/escape-rooms/the-blackwood-masquerade.js'),
};

export async function loadEscapeRoomData(roomId: string): Promise<EscapeRoomData | null> {
  const entry = ESCAPE_ROOM_CATALOG.find((r) => r.id === roomId);
  if (!entry || entry.hidden) return null;
  const loader = ROOM_LOADERS[roomId];
  if (!loader) return null;
  const mod = await loader();
  return mod.default;
}

const SAVE_PREFIX = 'escape-room-save:';

export function getRoomSave(roomId: string): EscapeRoomSaveData | null {
  try {
    const raw = localStorage.getItem(`${SAVE_PREFIX}${roomId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as EscapeRoomSaveData;
    if (!parsed || parsed.roomId !== roomId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setRoomSave(save: EscapeRoomSaveData): void {
  try {
    localStorage.setItem(`${SAVE_PREFIX}${save.roomId}`, JSON.stringify(save));
  } catch {
    // ignore storage quota errors
  }
}

export function clearRoomSave(roomId: string): void {
  try {
    localStorage.removeItem(`${SAVE_PREFIX}${roomId}`);
  } catch {
    // ignore storage errors
  }
}

export function getAllRoomSaves(): Record<string, EscapeRoomSaveData> {
  const result: Record<string, EscapeRoomSaveData> = {};
  for (const room of ESCAPE_ROOM_CATALOG) {
    const save = getRoomSave(room.id);
    if (save) {
      result[room.id] = save;
    }
  }
  return result;
}
