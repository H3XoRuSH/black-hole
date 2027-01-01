import { blankDrawing, record } from '../src/utils/pictionaryDrawing.js';
import { hintInterval, prepareNextQuestion, publicTriviaState, revealHint } from './games/trivia.js';
import { explode, warningWindow } from './games/word-bomb.js';
import { Socket, Server as SocketIOServer } from 'socket.io';
import { randomInt, randomUUID } from 'crypto';
import type { DrawingStroke, Player, Room, TriviaGameState as TGS, ChatMessage } from '../src/types/shared.js';
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateRecap, recapConversation, isRecapSupported } from './services/recapService.js';
import { generateAiQuestions, sanitizeTopic } from './services/triviaService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const gamesPath = path.join(__dirname, '..', 'src', 'assets', 'games.json');
let gamesConfig: any[] = [];
try {
  gamesConfig = JSON.parse(readFileSync(gamesPath, 'utf8'));
} catch (err) {
  console.error('Failed to load games config:', err);
}

export interface GameModule {
  createInitialState: (playerId: string) => any;
  resetState: (players: any[]) => any;
  makeMove: (room: Room, socket: Socket, data: any) => boolean;
  noTurns?: boolean;
  onGameStart?: (room: Room) => void | Promise<void>;
  getAIMove?: (gameState: any) => Promise<any>;
  revealNextLetter?: (gameState: any) => void;
}

const generateRoomKey = (): string => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let key = '';
  for (let i = 0; i < 6; i++) {
    key += characters.charAt(randomInt(0, characters.length));
  }
  return key;
};

const MAX_ROOMS = 500;
const IDLE_LOBBY_TTL_MS = 30 * 60 * 1000;
const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);
const VALID_JIGSAW_GRID_SIZES = new Set([4, 6, 8]);

export function createRoomManager(gamesRegistry: Record<string, GameModule>) {
  const rooms = new Map<string, Room>();
  const roomCreatedAt = new Map<string, number>();
  const socketRooms = new Map<string, { roomKey: string; playerNumber: number }>();
  // Key each grace period by the disconnected socket, even if seats swap on replay.
  const disconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const aiTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const bingoIntervals = new Map<string, ReturnType<typeof setInterval>>();
  const triviaTimers = new Map<string, ReturnType<typeof setTimeout>>();
  // Keep history across rooms created by the same host without broadcasting it.
  const triviaHistories = new WeakMap<Socket, NonNullable<Room['triviaHistory']>>();
  const pictionaryTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const blazingEightsTimers = new Map<string, ReturnType<typeof setTimeout>>();

  const bombTimers = new Map<string, ReturnType<typeof setTimeout>>();

  function stopBombTimer(roomKey: string) {
    clearTimeout(bombTimers.get(roomKey));
    bombTimers.delete(roomKey);
  }

  function scheduleBomb(roomKey: string, room: Room, io: SocketIOServer) {
    if (room.gameId !== 'word-bomb') return;
    stopBombTimer(roomKey);
    const state = room.gameState;
    if (state.winner || !state.fuseEndsAt) return;
    // Wake at the warning threshold first, then at detonation.
    const nextEvent = state.fuseEndsAt - (state.urgent ? 0 : warningWindow);
    bombTimers.set(roomKey, setTimeout(() => {
      bombTimers.delete(roomKey);
      if (rooms.get(roomKey)?.gameState !== state) return;
      if (Date.now() >= state.fuseEndsAt) explode(state);
      else state.urgent = true;
      broadcastGameState(roomKey, room, io);
      scheduleBomb(roomKey, room, io);
    }, Math.max(0, nextEvent - Date.now())));
  }

  function stopBlazingEightsTimer(roomKey: string) {
    const timer = blazingEightsTimers.get(roomKey);
    if (timer) {
      clearTimeout(timer);
      blazingEightsTimers.delete(roomKey);
    }
  }

  function scheduleBlazingEightsTimer(roomKey: string, room: Room, io: SocketIOServer) {
    stopBlazingEightsTimer(roomKey);
    if (room.gameId !== 'blazing-eights' || !room.gameStarted || room.gameState.winner) return;
    const seconds = Number(room.gameState.turnTimerSeconds || 0);
    if (seconds <= 0) return;

    const deadline = room.gameState.turnDeadline || Date.now() + seconds * 1000;
    room.gameState.turnDeadline = deadline;
    const delay = Math.max(0, deadline - Date.now());

    const timer = setTimeout(() => {
      if (blazingEightsTimers.get(roomKey) !== timer) return;
      blazingEightsTimers.delete(roomKey);
      if (Date.now() < deadline) {
        scheduleBlazingEightsTimer(roomKey, room, io);
        return;
      }
      const currentRoom = rooms.get(roomKey);
      if (!currentRoom || !currentRoom.gameStarted || currentRoom.gameState.winner) return;
      const mod = gamesRegistry['blazing-eights'] as any;
      if (mod?.handleTurnTimeout && mod.handleTurnTimeout(currentRoom)) {
        broadcastGameState(roomKey, currentRoom, io);
        scheduleBlazingEightsTimer(roomKey, currentRoom, io);
      }
    }, delay);
    blazingEightsTimers.set(roomKey, timer);
  }

  function startBingoTimer(roomKey: string, room: Room, io: SocketIOServer) {
    stopBingoTimer(roomKey);
    if (room.gameId !== 'bingo') return;
    const interval = setInterval(() => {
      const currentRoom = rooms.get(roomKey);
      if (!currentRoom || !currentRoom.gameStarted || currentRoom.gameState.winner) {
        stopBingoTimer(roomKey);
        return;
      }
      const gameState = currentRoom.gameState;
      const remaining: number[] = [];
      for (let n = 1; n <= 75; n++) {
        if (!gameState.drawnNumbers.includes(n)) remaining.push(n);
      }
      if (remaining.length === 0) {
        stopBingoTimer(roomKey);
        return;
      }
      const pick = remaining[Math.floor(Math.random() * remaining.length)];
      gameState.drawnNumbers.push(pick);
      if (remaining.length === 1) stopBingoTimer(roomKey);
      gameState.totalMoves++;
      gameState.players.forEach((p: any) => (p.ready = false));
      if (!gameState.moveHistory) {
        gameState.moveHistory = [];
      }
      gameState.moveHistory.push({
        player: 0,
        action: 'draw',
        timestamp: Date.now(),
        pick,
      });
      broadcastGameState(roomKey, currentRoom, io);
    }, 5000);
    bingoIntervals.set(roomKey, interval);
  }

  function stopBingoTimer(roomKey: string) {
    const interval = bingoIntervals.get(roomKey);
    if (interval) {
      clearInterval(interval);
      bingoIntervals.delete(roomKey);
    }
  }

  function stopTriviaTimers(roomKey: string) {
    clearTimeout(triviaTimers.get(roomKey));
    triviaTimers.delete(roomKey);
  }

  function startPictionaryTimer(roomKey: string, room: Room, io: SocketIOServer) {
    stopPictionaryTimer(roomKey);
    if (room.gameId !== 'pictionary') return;
    const gameState = room.gameState as any;
    if (gameState.phase !== 'drawing') return;
    const duration = (gameState.timerDuration || 60) * 1000;
    const mod = gamesRegistry['pictionary'] as any;
    const totalReveals = gameState.revealPositions?.length || 0;
    const revealInterval = totalReveals > 0 ? duration / totalReveals : Infinity;
    let nextRevealAt = revealInterval;
    const interval = setInterval(() => {
      const currentRoom = rooms.get(roomKey);
      if (!currentRoom || !currentRoom.gameStarted || currentRoom.gameState.winner || currentRoom.gameState.phase !== 'drawing') {
        stopPictionaryTimer(roomKey);
        return;
      }
      const gs = currentRoom.gameState as any;
      const remaining = gs.deadline - Date.now();
      if (remaining <= 0) return;
      const elapsed = duration - remaining;
      gs.timeRemaining = Math.ceil(remaining / 1000);
      if (mod?.revealNextLetter && elapsed >= nextRevealAt && gs.revealedLetters?.length < totalReveals) {
        mod.revealNextLetter(gs);
        nextRevealAt += revealInterval;
      }
      broadcastGameState(roomKey, currentRoom, io);
    }, 1000);
    const timer = setTimeout(() => {
      stopPictionaryTimer(roomKey);
      const currentRoom = rooms.get(roomKey);
      if (!currentRoom || !currentRoom.gameStarted) return;
      const gs = currentRoom.gameState as any;
      if (gs.phase === 'drawing') {
        const mod = gamesRegistry['pictionary'];
        if (mod && (mod as any).timeUp) {
          (mod as any).timeUp(currentRoom);
          broadcastGameState(roomKey, currentRoom, io);
        }
      }
    }, Math.max(0, gameState.deadline - Date.now()));
    pictionaryTimers.set(roomKey, timer);
    pictionaryTimers.set(roomKey + '-interval', interval as any);
  }

  function stopPictionaryTimer(roomKey: string) {
    const timer = pictionaryTimers.get(roomKey);
    if (timer) {
      clearTimeout(timer);
      pictionaryTimers.delete(roomKey);
    }
    const interval = pictionaryTimers.get(roomKey + '-interval');
    if (interval) {
      clearInterval(interval as any);
      pictionaryTimers.delete(roomKey + '-interval');
    }
  }

  function advanceTriviaToNextOrEnd(roomKey: string, io: SocketIOServer) {
    const r = rooms.get(roomKey);
    if (!r) return;
    const s = r.gameState as TGS;
    prepareNextQuestion(r);
    if (s.currentQuestionIndex >= s.questions.length) {
      const maxScore = Math.max(...Object.values(s.scores));
      const winners = Object.entries(s.scores)
        .filter(([, sc]) => sc === maxScore)
        .map(([p]) => parseInt(p));
      if (s.players.length <= 1) {
        s.winner = `Final Score: ${s.scores[1] || 0}/${s.questions.length}`;
      } else if (winners.length === 1) {
        const winningPlayer = s.players.find((p) => p.player === winners[0]);
        const winnerName = winningPlayer?.name || `Player ${winners[0]}`;
        s.winner = `${winnerName} wins!`;
      } else {
        s.winner = `Tie game!`;
      }
      s.phase = 'game-over';
      s.players.forEach((p: any) => (p.ready = false));
      broadcastGameState(roomKey, r, io);
    } else {
      broadcastGameState(roomKey, r, io);
      scheduleTriviaNextPhase(roomKey, io);
    }
  }

  function scheduleTriviaNextPhase(roomKey: string, io: SocketIOServer) {
    const room = rooms.get(roomKey);
    if (!room || room.gameId !== 'trivia') return;
    const gs = room.gameState as TGS;
    stopTriviaTimers(roomKey);
    if (gs.phase === 'game-over' || gs.phase === 'lobby') return;

    const showingResult = gs.phase === 'solved';
    const nextHint = gs.answerDeadline - Math.max(0, gs.totalLetters - gs.revealIndex - 1) * hintInterval;
    const delay = showingResult ? (gs.solvedBy === null ? 4000 : 3000) : nextHint - Date.now();
    const timer = setTimeout(() => {
      if (triviaTimers.get(roomKey) !== timer || room.gameState !== gs) return;
      triviaTimers.delete(roomKey);
      if (showingResult) {
        advanceTriviaToNextOrEnd(roomKey, io);
        return;
      }
      // A timer can wake just before its scheduled millisecond.
      if (Date.now() < nextHint) {
        scheduleTriviaNextPhase(roomKey, io);
        return;
      }
      revealHint(gs);
      broadcastGameState(roomKey, room, io);
      scheduleTriviaNextPhase(roomKey, io);
    }, delay);
    triviaTimers.set(roomKey, timer);
  }

  function getFilteredState(room: Room, playerNum: number) {
    const gs = { ...room.gameState };
    delete gs.moveHistory;
    if (room.gameId === 'starwake') gs.serverNow = Date.now();
    if (room.gameId === 'word-bomb') {
      delete gs.fuseEndsAt;
      delete gs.usedWords;
    }
    if (room.gameId === 'bingo') {
      gs.cards = gs.cards[playerNum] ? { [playerNum]: gs.cards[playerNum] } : {};
      gs.daubed = gs.daubed[playerNum] ? { [playerNum]: gs.daubed[playerNum] } : {};
    }
    if (room.gameId === 'infinite-word-chain') {
      delete gs.pendingPairs;
    }

    if (Array.isArray(gs.players)) {
      gs.players = gs.players.map((p: any) => {
        if (!p) return p;
        const sanitized = { ...p };
        delete sanitized.sessionToken;
        return sanitized;
      });
    }

    if (room.gameId === 'trivia') return publicTriviaState(gs);
    if (room.gameId === 'battleship') {
      const bs = gamesRegistry['battleship'] as any;
      return bs.getFilteredState(gs, playerNum);
    }
    if (room.gameId === 'pictionary') {
      delete gs.wordHistory;
      delete gs.revealPositions;
      if (gs.currentDrawer !== playerNum || gs.phase !== 'choosing') gs.wordChoices = [];
      const isDrawer = gs.currentDrawer === playerNum;
      const isOver = gs.phase === 'reveal' || gs.phase === 'game-over';
      if (!isDrawer && !isOver) {
        if (gs.phase === 'drawing' && gs.currentWord) {
          const revealed = (gs.revealedLetters || []) as number[];
          gs.currentWord = gs.currentWord.split('').map((ch: string, i: number) =>
            ch === ' ' ? ' ' : revealed.includes(i) ? ch : '_'
          ).join('');
        } else {
          gs.currentWord = '';
        }
      }
      return gs;
    }
    if (room.gameId === 'escape-room' && gs.nodes) {
      gs.nodes = gs.nodes.map((node: any) => {
        if (node.type === 'puzzle') {
          return {
            ...node,
            answer: node.solved ? node.answer : undefined,
            hints: (node.hints || []).map((h: string, idx: number) =>
              idx < (node.hintsRevealed || 0) ? h : 'Locked hint'
            ),
          };
        }
        return node;
      });
    }
    if (room.gameId === 'spot-it') {
      delete gs.drawPile;
      gs.serverNow = Date.now();
      gs.activeCards = gs.activeCards[playerNum] ? { [playerNum]: gs.activeCards[playerNum] } : {};
      gs.penaltyUntil = { [playerNum]: gs.penaltyUntil[playerNum] || 0 };
    }
    if (room.gameId === 'blazing-eights') {
      const be = gamesRegistry['blazing-eights'] as any;
      return be?.getFilteredState ? be.getFilteredState(gs, playerNum) : gs;
    }
    return gs;
  }

  function broadcastGameState(roomKey: string, room: Room, io: SocketIOServer) {
    if (['battleship', 'bingo', 'pictionary', 'blazing-eights', 'spot-it'].includes(room.gameId)) {
      room.gameState.players.forEach((p: any) => {
        io.to(p.id).emit('game-state', getFilteredState(room, p.player));
      });
    } else {
      io.to(roomKey).emit('game-state', getFilteredState(room, 0));
    }
  }

  function triggerAIMoveIfActive(roomKey: string, room: Room, io: SocketIOServer) {
    if (!room.gameStarted || room.gameState.winner) return;

    const aiSupportedGames = ['black-hole', 'connect-four', 'dots-and-boxes', 'battleship', 'checkers'];
    if (!aiSupportedGames.includes(room.gameId)) return;

    const aiPlayer = room.gameState.players.find((p: any) => p.isAI);
    if (!aiPlayer) return;

    const isAITurn = (() => {
      if (room.gameId === 'battleship') {
        if (room.gameState.phase === 'placement') {
          const aiNum = aiPlayer.player;
          return aiNum === 1 ? !room.gameState.p1Placed : !room.gameState.p2Placed;
        }
        if (room.gameState.phase === 'playing') {
          const currPlayer = room.gameState.players.find((p: any) => p.player === room.gameState.currentPlayer);
          return currPlayer?.isAI;
        }
        return false;
      }
      const currPlayer = room.gameState.players.find((p: any) => p.player === room.gameState.currentPlayer);
      return currPlayer?.isAI;
    })();

    if (isAITurn) {
      if (aiTimers.has(roomKey)) return;
      const state = room.gameState;
      aiTimers.set(roomKey, setTimeout(() => {
        aiTimers.delete(roomKey);
        const currentRoom = rooms.get(roomKey);
        if (currentRoom !== room || currentRoom.gameState !== state || state.winner) return;

        const currentAI = currentRoom.gameState.players.find((p: any) => p.isAI);
        if (!currentAI) return;

        const stillAITurn = (() => {
          if (currentRoom.gameId === 'battleship') {
            if (currentRoom.gameState.phase === 'placement') {
              const aiNum = currentAI.player;
              return aiNum === 1 ? !currentRoom.gameState.p1Placed : !currentRoom.gameState.p2Placed;
            }
            if (currentRoom.gameState.phase === 'playing') {
              const currPlayer = currentRoom.gameState.players.find((p: any) => p.player === currentRoom.gameState.currentPlayer);
              return currPlayer?.isAI;
            }
            return false;
          }
          const currPlayer = currentRoom.gameState.players.find((p: any) => p.player === currentRoom.gameState.currentPlayer);
          return currPlayer?.isAI;
        })();

        if (!stillAITurn) return;

        const gameModule = gamesRegistry[currentRoom.gameId];
        if (!gameModule || !gameModule.getAIMove) return;

        gameModule.getAIMove(currentRoom.gameState)
          .then((moveData) => {
            if (rooms.get(roomKey)?.gameState !== state) return;
            const data = {
              roomKey,
              ...moveData
            };
            const mockSocket = {
              id: currentAI.id,
              emit: (event: string, payload: any) => {
                console.log(`[AI socket emit] event: ${event}`, payload);
              }
            } as any;
            manager.makeMove(data, mockSocket, io);
          })
          .catch((err) => {
            console.error('Error during AI move:', err);
          });
      }, 600));
    }
  }

  function cancelDisconnect(socketId: string) {
    clearTimeout(disconnectTimers.get(socketId));
    disconnectTimers.delete(socketId);
  }

  function closeRoom(roomKey: string, room: Room) {
    rooms.delete(roomKey);
    roomCreatedAt.delete(roomKey);
    stopBombTimer(roomKey);
    stopBingoTimer(roomKey);
    stopTriviaTimers(roomKey);
    stopPictionaryTimer(roomKey);
    stopBlazingEightsTimer(roomKey);
    clearTimeout(aiTimers.get(roomKey));
    aiTimers.delete(roomKey);
    for (const player of room.gameState.players) {
      cancelDisconnect(player.id);
      if (socketRooms.get(player.id)?.roomKey === roomKey) socketRooms.delete(player.id);
    }
  }

  function waitingForPlayers(room: Room) {
    return room.gameState.players.some((p: Player) => disconnectTimers.has(p.id));
  }

  function pruneIdleLobbies() {
    const cutoff = Date.now() - IDLE_LOBBY_TTL_MS;
    for (const [key, createdAt] of roomCreatedAt.entries()) {
      const room = rooms.get(key);
      if (room && !room.gameStarted && createdAt < cutoff) {
        closeRoom(key, room);
      }
    }
  }

  function detachFromExistingRoom(socket: Socket, io?: SocketIOServer) {
    const existing = socketRooms.get(socket.id);
    if (!existing) return;
    const oldRoom = rooms.get(existing.roomKey);
    if (!oldRoom) {
      socketRooms.delete(socket.id);
      return;
    }
    if (io) {
      manager.leaveRoom(existing.roomKey, socket, io);
      return;
    }
    const playerIndex = oldRoom.gameState.players.findIndex((p: any) => p.id === socket.id);
    if (playerIndex !== -1) {
      const leavingPlayer = oldRoom.gameState.players[playerIndex];
      if (oldRoom.gameStarted || leavingPlayer.player === 1) {
        socket.leave?.(existing.roomKey);
        closeRoom(existing.roomKey, oldRoom);
      } else {
        oldRoom.gameState.players.splice(playerIndex, 1);
        oldRoom.gameState.players.forEach((p: any, idx: number) => {
          p.player = idx + 1;
          p.ready = false;
          socketRooms.set(p.id, { roomKey: existing.roomKey, playerNumber: p.player });
        });
        socket.leave?.(existing.roomKey);
      }
    }
    socketRooms.delete(socket.id);
  }

  const manager = {
    createRoom(gameId: string, socket: Socket) {
      detachFromExistingRoom(socket);
      if (rooms.size >= MAX_ROOMS) {
        pruneIdleLobbies();
        if (rooms.size >= MAX_ROOMS) {
          socket.emit('room-error', { message: 'Server is currently at room capacity. Please try again shortly.' });
          return '';
        }
      }

      let roomKey = generateRoomKey();
      while (rooms.has(roomKey)) roomKey = generateRoomKey();

      const game = gamesRegistry[gameId] || gamesRegistry['black-hole'];
      const initialGameState = game.createInitialState(socket.id);
      initialGameState.moveHistory = [];
      initialGameState.recap = undefined;
      initialGameState.recapLoading = false;

      const gameConfig = gamesConfig.find((g: any) => g.id === gameId);
      initialGameState.minPlayers = gameConfig?.minPlayers ?? 2;
      initialGameState.maxPlayers = gameConfig?.maxPlayers ?? 2;

      const sessionToken = randomUUID();
      initialGameState.players[0].name = initialGameState.players[0].name || 'Player 1';
      initialGameState.players[0].sessionToken = sessionToken;
      rooms.set(roomKey, { gameId, gameState: initialGameState, gameStarted: false, recap: undefined, recapConversations: new Map(), chatMessages: [] });
      roomCreatedAt.set(roomKey, Date.now());
      socket.join(roomKey);
      socketRooms.set(socket.id, { roomKey, playerNumber: 1 });
      const room = rooms.get(roomKey)!;
      if (gameId === 'trivia') {
        room.triviaHistory = triviaHistories.get(socket) ?? new Map();
        triviaHistories.set(socket, room.triviaHistory);
      }
      socket.emit('waiting-for-player', { roomKey, player: 1, gameId, gameState: getFilteredState(room, 1), sessionToken });
      return roomKey;
    },

    joinRoom(roomKey: string, gameId: string, socket: Socket, io: SocketIOServer) {
      if (!rooms.has(roomKey)) {
        socket.emit('room-error', { message: 'Room does not exist.' });
        return;
      }
      const room = rooms.get(roomKey)!;
      if (gameId && room.gameId !== gameId) {
        socket.emit('room-error', { message: 'This room is for a different game.' });
        return;
      }
      if (room.gameStarted) {
        socket.emit('room-error', { message: 'Game has already started.' });
        return;
      }
      const gameConfig = gamesConfig.find((g: any) => g.id === room.gameId);
      const maxPlayers = gameConfig?.maxPlayers ?? 2;
      if (room.gameState.players.length >= maxPlayers) {
        socket.emit('room-error', { message: 'Room is full.' });
        return;
      }
      if (room.gameState.players.some((p: any) => p.id === socket.id)) {
        return;
      }
      detachFromExistingRoom(socket, io);
      if (!rooms.has(roomKey)) {
        socket.emit('room-error', { message: 'Room does not exist.' });
        return;
      }
      const sessionToken = randomUUID();
      const playerNumber = room.gameState.players.length + 1;
      room.gameState.players.push({ id: socket.id, player: playerNumber, ready: false, name: `Player ${playerNumber}`, sessionToken });
      socket.join(roomKey);
      socketRooms.set(socket.id, { roomKey, playerNumber });

      socket.emit('waiting-for-player', { roomKey, player: playerNumber, gameId: room.gameId, gameState: getFilteredState(room, playerNumber), chatMessages: room.chatMessages || [], sessionToken });
      broadcastGameState(roomKey, room, io);
    },

    toggleReady(roomKey: string, socket: Socket, io: SocketIOServer) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (room.gameStarted) return;
      const player = room.gameState.players.find((p: any) => p.id === socket.id);
      if (player) {
        player.ready = !player.ready;
        broadcastGameState(roomKey, room, io);
      }
    },

    renamePlayer(roomKey: string, socket: Socket, name: string, io: SocketIOServer) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (room.gameStarted) return;
      const player = room.gameState.players.find((p: any) => p.id === socket.id);
      if (player) {
        if (typeof name !== 'string') return;
        const sanitized = name.trim().slice(0, 15).replace(/[<>]/g, '');
        player.name = sanitized || player.name;
        broadcastGameState(roomKey, room, io);
      }
    },

    startGame(roomKey: string, socket: Socket, io: SocketIOServer) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      const host = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!host || host.player !== 1) {
        socket.emit('room-error', { message: 'Only the host can start the game.' });
        return;
      }
      const gameConfig = gamesConfig.find((g: any) => g.id === room.gameId);
      const minPlayers = gameConfig?.minPlayers ?? 2;
      if (room.gameState.players.length < minPlayers) {
        socket.emit('room-error', { message: `Waiting for at least ${minPlayers} players to join.` });
        return;
      }
      const allReady = room.gameState.players.every((p: any) => p.ready);
      if (!allReady) {
        socket.emit('room-error', { message: 'All players must be ready to start.' });
        return;
      }
      if (room.gameId === 'trivia' && room.gameState.triviaOptions?.isGeneratingAi) return;
      room.gameStarted = true;
      room.gameState.players.forEach((p: any) => p.ready = false);

      const gameModule = gamesRegistry[room.gameId];
      let startPromise: Promise<void> | undefined;
      if (gameModule?.onGameStart) {
        const result = gameModule.onGameStart(room);
        if (result) startPromise = Promise.resolve(result);
      }

      room.gameState.players.forEach((player: any) => {
        io.to(player.id).emit('room-started', {
          roomKey,
          player: player.player,
          gameId: room.gameId,
          gameState: getFilteredState(room, player.player),
        });
      });
      triggerAIMoveIfActive(roomKey, room, io);
      startBingoTimer(roomKey, room, io);
      scheduleBomb(roomKey, room, io);
      scheduleBlazingEightsTimer(roomKey, room, io);

      if (room.gameId === 'trivia') {
        (startPromise || Promise.resolve()).then(() => {
          const r = rooms.get(roomKey);
          if (r) {
            broadcastGameState(roomKey, r, io);
            scheduleTriviaNextPhase(roomKey, io);
          }
        });
      }

      if (room.gameId === 'infinite-word-chain' || room.gameId === 'escape-room') {
        (startPromise || Promise.resolve()).then(() => {
          const r = rooms.get(roomKey);
          if (r) {
            broadcastGameState(roomKey, r, io);
          }
        });
      }
    },

    validateRoom(roomKey: string, socket: Socket) {
      const uppercaseKey = roomKey ? roomKey.toUpperCase() : '';
      if (!rooms.has(uppercaseKey)) {
        socket.emit('room-validation-error', { message: 'Room does not exist.' });
        return;
      }
      const room = rooms.get(uppercaseKey)!;
      if (room.gameStarted) {
        socket.emit('room-validation-error', { message: 'Game has already started.' });
        return;
      }
      const gameConfig = gamesConfig.find((g: any) => g.id === room.gameId);
      const maxPlayers = gameConfig?.maxPlayers ?? 2;
      if (room.gameState.players.length >= maxPlayers) {
        socket.emit('room-validation-error', { message: 'Room is full.' });
        return;
      }
      socket.emit('room-validated', { roomKey: uppercaseKey, gameId: room.gameId });
    },

    leaveRoom(roomKey: string, socket: Socket, io: SocketIOServer) {
      if (rooms.has(roomKey)) {
        const room = rooms.get(roomKey)!;
        const playerIndex = room.gameState.players.findIndex((p: any) => p.id === socket.id);
        if (playerIndex !== -1) {
          const leavingPlayer = room.gameState.players[playerIndex];
          if (room.gameId === 'jigsaw') {
            (gamesRegistry['jigsaw'] as any)?.releasePlayerLocks?.(room, socket.id);
          }
          if (room.gameStarted) {
            socket.to(roomKey).emit('player-disconnected', {
              message: 'A player has left the game. Returning to lobby.',
              gameId: room.gameId,
            });
            socket.leave(roomKey);
            closeRoom(roomKey, room);
          } else {
            if (leavingPlayer.player === 1) {
              socket.to(roomKey).emit('room-closed', {
                message: 'The host has closed the room.',
              });
              socket.leave(roomKey);
              closeRoom(roomKey, room);
            } else {
              room.gameState.players.splice(playerIndex, 1);
              room.gameState.players.forEach((p: any, idx: number) => {
                p.player = idx + 1;
                p.ready = false;
                socketRooms.set(p.id, { roomKey, playerNumber: p.player });
                io.to(p.id).emit('player-role', { player: p.player });
              });
              socket.leave(roomKey);
              broadcastGameState(roomKey, room, io);
            }
          }
        }
      }
      socketRooms.delete(socket.id);
    },

    reconnectRoom(roomKey: string, playerNumber: number, socket: Socket, io: SocketIOServer, sessionToken?: string) {
      if (!rooms.has(roomKey)) {
        socket.emit('reconnect-fail', { message: 'That room is no longer available.' });
        return;
      }
      const room = rooms.get(roomKey)!;
      // A rematch may have swapped the absent player's seat after they voted.
      const returning = room.gameState.players.find((p: Player) =>
        sessionToken && p.sessionToken === sessionToken && disconnectTimers.has(p.id)
      );
      if (returning) playerNumber = returning.player;
      const player = room.gameState.players.find((p: any) => p.player === playerNumber);
      if (!player) {
        socket.emit('reconnect-fail', { message: 'Could not find your player slot.' });
        return;
      }
      if (player.isAI) {
        socket.emit('reconnect-fail', { message: 'Cannot reconnect to an AI player slot.' });
        return;
      }
      if (!player.sessionToken || player.sessionToken !== sessionToken) {
        socket.emit('reconnect-fail', { message: 'Authentication failed. Invalid session token.' });
        return;
      }
      cancelDisconnect(player.id);
      if (player.id && player.id !== socket.id) {
        socketRooms.delete(player.id);
        if (room.gameId === 'jigsaw') {
          (gamesRegistry['jigsaw'] as any)?.releasePlayerLocks?.(room, player.id);
        }
        if (room.gameId === 'escape-room') {
          for (const records of [room.gameState.playerNodePaths, room.gameState.playerInventories]) {
            if (records[player.id]) {
              records[socket.id] = records[player.id];
              delete records[player.id];
            }
          }
        }
      }
      player.id = socket.id;
      if (playerNumber === 1 && room.triviaHistory) triviaHistories.set(socket, room.triviaHistory);
      socket.join(roomKey);
      socketRooms.set(socket.id, { roomKey, playerNumber });

      const gameStarted = room.gameStarted || false;
      socket.emit('reconnect-success', {
        roomKey,
        player: playerNumber,
        gameId: room.gameId,
        gameState: getFilteredState(room, playerNumber),
        gameStarted,
        waitingForPlayers: waitingForPlayers(room),
        chatMessages: room.chatMessages || [],
        sessionToken: player.sessionToken,
      });
      socket.to(roomKey).emit('player-reconnected', {
        message: 'A player has reconnected!',
        waitingForPlayers: waitingForPlayers(room),
        gameId: room.gameId,
      });
      broadcastGameState(roomKey, room, io);
    },

    handleDisconnect(socketId: string, io: SocketIOServer) {
      const info = socketRooms.get(socketId);
      if (!info) return;
      const { roomKey, playerNumber } = info;
      socketRooms.delete(socketId);

      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;

      if (room.gameStarted && gamesConfig.some((g) => g.id === room.gameId && g.status === 'active')) {
        if (room.gameId === 'jigsaw') {
          const released = (gamesRegistry['jigsaw'] as any)?.releasePlayerLocks?.(room, socketId);
          if (released) {
            broadcastGameState(roomKey, room, io);
          }
        }
        // Round clocks keep running while a seat is away.
        disconnectTimers.set(socketId, setTimeout(() => {
          if (rooms.get(roomKey) !== room) return;
          io.in(roomKey).emit('player-disconnected', {
            message: 'A player could not reconnect. Returning to lobby.',
            gameId: room.gameId,
          });
          closeRoom(roomKey, room);
        }, 30_000));
        io.to(roomKey).emit('player-disconnected', {
          message: 'Waiting for a player to reconnect...',
          gameId: room.gameId,
          canReconnect: true,
        });
        return;
      }

      if (room.gameStarted) {
        io.in(roomKey).emit('player-disconnected', {
          message: 'A player has disconnected. Returning to lobby.',
          gameId: room.gameId,
        });
        closeRoom(roomKey, room);
      } else {
        if (playerNumber === 1) {
          io.in(roomKey).emit('room-closed', {
            message: 'The host has disconnected.',
          });
          closeRoom(roomKey, room);
        } else {
          const idx = room.gameState.players.findIndex((p: any) => p.player === playerNumber);
          if (idx !== -1) {
            room.gameState.players.splice(idx, 1);
            room.gameState.players.forEach((p: any, i: number) => {
              p.player = i + 1;
              p.ready = false;
              socketRooms.set(p.id, { roomKey, playerNumber: p.player });
              io.to(p.id).emit('player-role', { player: p.player });
            });
            broadcastGameState(roomKey, room, io);
          }
        }
      }
    },

    async makeMove(data: any, socket: Socket, io: SocketIOServer) {
      if (!data || typeof data !== 'object' || typeof data.roomKey !== 'string') {
        socket.emit('invalid-move', { message: 'Invalid move payload.' });
        return;
      }
      const { roomKey } = data;
      if (!rooms.has(roomKey)) {
        socket.emit('invalid-move', { message: 'Room does not exist.' });
        return;
      }
      const room = rooms.get(roomKey)!;
      const game = gamesRegistry[room.gameId];
      const player = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!player) {
        socket.emit('invalid-move', { message: 'You are not in this room.' });
        return;
      }
      const isPlayingPhase = !room.gameState.phase || room.gameState.phase === 'playing';
      if (!game?.noTurns && isPlayingPhase && player.player !== room.gameState.currentPlayer) {
        socket.emit('invalid-move', { message: 'Not your turn.' });
        return;
      }
      if (game) {
        const prevCheckersPiece = room.gameId === 'checkers'
          ? room.gameState.board?.[data.fromRow]?.[data.fromCol]
          : undefined;

        const state = room.gameState;
        // A move can reach the event loop before the overdue fuse callback.
        if (room.gameId === 'word-bomb' && state.fuseEndsAt && Date.now() >= state.fuseEndsAt) {
          explode(state);
          scheduleBomb(roomKey, room, io);
          broadcastGameState(roomKey, room, io);
          return;
        }
        const success = await game.makeMove(room, socket, data);
        if (rooms.get(roomKey) !== room || room.gameState !== state) return;
        if (room.gameId === 'starwake') {
          if (!success) return;
          broadcastGameState(roomKey, room, io);
          return;
        }
        if (success) {
          if (!room.gameState.moveHistory) {
            room.gameState.moveHistory = [];
          }
          const moveRecord: any = {
            player: player.player,
            timestamp: Date.now(),
            ...data,
          };
          if (room.gameId === 'black-hole') {
            moveRecord.tileValue = Math.floor((room.gameState.totalMoves - 1) / 2) + 1;
          } else if (room.gameId === 'connect-four' && room.gameState.lastMove) {
            moveRecord.row = room.gameState.lastMove.row;
          } else if (room.gameId === 'dots-and-boxes') {
            moveRecord.boxesEarned = room.gameState.lastMove.boxKeys.length;
          } else if (room.gameId === 'battleship' && data.action === 'shoot' && room.gameState.lastShotResult) {
            moveRecord.hit = room.gameState.lastShotResult.hit;
            moveRecord.sunkShipName = room.gameState.lastShotResult.sunkShipName;
          } else if (room.gameId === 'checkers') {
            const newPiece = room.gameState.board?.[data.toRow]?.[data.toCol];
            const wasKing = prevCheckersPiece === 3 || prevCheckersPiece === 4;
            moveRecord.isCapture = Math.abs(data.toRow - data.fromRow) === 2;
            moveRecord.wasKing = wasKing;
            moveRecord.isPromotion = !wasKing && (newPiece === 3 || newPiece === 4);
            moveRecord.continuedJump = Boolean(room.gameState.mustCapturePos);
          }
          room.gameState.moveHistory.push(moveRecord);

          if (room.gameId === 'bingo' && room.gameState.winner) {
            stopBingoTimer(roomKey);
          }

          if (room.gameId === 'pictionary') {
            if (room.gameState.phase === 'choosing') room.drawing = undefined;
            if (room.gameState.phase !== 'drawing') {
              stopPictionaryTimer(roomKey);
            }
          }

          if (room.gameId === 'blazing-eights') {
            if (room.gameState.winner) {
              stopBlazingEightsTimer(roomKey);
            } else if (!room.gameState.pendingDrawnCardId) {
              scheduleBlazingEightsTimer(roomKey, room, io);
            }
          }

          if (room.gameId === 'word-bomb') scheduleBomb(roomKey, room, io);
          broadcastGameState(roomKey, room, io);

          if (room.gameId === 'trivia') {
            scheduleTriviaNextPhase(roomKey, io);
          }

          if (room.gameId === 'pictionary') {
            if (room.gameState.phase === 'drawing' && room.gameState.drawerReady && !pictionaryTimers.has(roomKey)) {
              startPictionaryTimer(roomKey, room, io);
            }
          }

          triggerAIMoveIfActive(roomKey, room, io);
        }
      } else {
        socket.emit('invalid-move', { message: 'Unsupported game type.' });
      }
    },

    requestRecap(roomKey: string, socket: Socket, io?: SocketIOServer, options?: { retry?: boolean }) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (!isRecapSupported(room.gameId)) return;
      if (!room.gameState.winner) return;

      const playerEntry = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!playerEntry) return;

      const existing = room.recap;
      if (existing?.loading) {
        socket.emit('recap-loading');
        return;
      }
      if (existing?.report && (!options?.retry || !existing.canRetry)) {
        socket.emit('recap-generated', { report: existing.report, canRetry: existing.canRetry });
        return;
      }

      const matchStateRef = room.gameState;
      room.recap = { report: null, loading: true, canRetry: false };
      socket.emit('recap-loading');

      generateRecap(room.gameId, room.gameState)
        .then((result) => {
          if (room.gameState !== matchStateRef) return;
          if (!result) {
            room.recap = undefined;
            const target = io ? io.to(roomKey) : socket;
            target.emit('recap-generated', { report: null, canRetry: false });
            return;
          }
          room.recap = { report: result.report, loading: false, canRetry: result.canRetry };
          const target = io ? io.to(roomKey) : socket;
          target.emit('recap-generated', { report: result.report, canRetry: result.canRetry });
        })
        .catch((err) => {
          console.error('Failed to generate recap:', err);
          if (room.gameState !== matchStateRef) return;
          room.recap = undefined;
          const target = io ? io.to(roomKey) : socket;
          target.emit('recap-error', { message: 'Failed to generate match recap. Please try again.' });
        });
    },

    recapQuestion(roomKey: string, socket: Socket, data: { question: string }) {
      if (!rooms.has(roomKey)) {
        socket.emit('recap-answer', { error: 'Room does not exist.' });
        return;
      }
      const room = rooms.get(roomKey)!;
      if (!isRecapSupported(room.gameId)) {
        socket.emit('recap-answer', { error: 'AI Recap is not supported for this game.' });
        return;
      }
      if (!room.gameState.winner) {
        socket.emit('recap-answer', { error: 'Game is not over yet.' });
        return;
      }

      const playerEntry = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!playerEntry) return;
      const playerNum = playerEntry.player;

      const cleanQuestion = data.question.trim().slice(0, 500);
      if (!cleanQuestion) {
        socket.emit('recap-answer', { error: 'Please enter a question.' });
        return;
      }

      const recapReport = room.recap?.report;
      if (!recapReport) {
        socket.emit('recap-answer', { error: 'Generate a recap first before asking questions.' });
        return;
      }

      if (!room.recapConversations) room.recapConversations = new Map();
      if (!room.recapConversations.has(playerNum)) {
        room.recapConversations.set(playerNum, []);
      }
      const history = room.recapConversations.get(playerNum)!;
      const matchStateRef = room.gameState;

      socket.emit('recap-answering');
      recapConversation(room.gameId, room.gameState, recapReport, history, cleanQuestion, playerNum)
        .then((answer) => {
          if (room.gameState !== matchStateRef) return;
          history.push({ role: 'user', content: cleanQuestion });
          history.push({ role: 'assistant', content: answer });
          if (history.length > 10) {
            history.splice(0, history.length - 10);
          }
          socket.emit('recap-answer', { question: cleanQuestion, answer });
        })
        .catch((err) => {
          console.error('Failed to answer recap question:', err);
          if (room.gameState !== matchStateRef) return;
          socket.emit('recap-answer', { error: 'Failed to process your question.' });
        });
    },

    async newGame(roomKey: string, socket: Socket, io: SocketIOServer) {
      if (!rooms.has(roomKey)) {
        socket.emit('room-error', { message: 'Room does not exist.' });
        return;
      }
      const room = rooms.get(roomKey)!;
      const player = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!player) {
        socket.emit('room-error', { message: 'You are not in this room.' });
        return;
      }
      const trivia = room.gameId === 'trivia' ? room.gameState as TGS : undefined;
      if (['starwake', 'word-bomb', 'pictionary', 'bingo', 'spot-it'].includes(room.gameId) && !room.gameState.winner) return;
      if (trivia && (trivia.phase !== 'game-over' || trivia.triviaOptions.isGeneratingAi)) return;
      player.ready = true;
      io.to(roomKey).emit('player-ready', { player: player.player });

      // Auto-ready any AI players
      room.gameState.players.forEach((p: any) => {
        if (p.isAI) {
          p.ready = true;
          io.to(roomKey).emit('player-ready', { player: p.player });
        }
      });

      const allReady = room.gameState.players.every((p: any) => p.ready);
      const playerCount = room.gameState.players.length;
      const gameConfig = gamesConfig.find((g: any) => g.id === room.gameId);
      const minPlayers = gameConfig?.minPlayers ?? 2;
      if (allReady && playerCount >= minPlayers) {
        const game = gamesRegistry[room.gameId];
        if (game) {
          const customTopic = trivia?.triviaOptions.customTopic;
          let nextDeck;
          if (trivia && customTopic) {
            trivia.triviaOptions = { customTopic, isGeneratingAi: true };
            broadcastGameState(roomKey, room, io);
            try {
              nextDeck = await generateAiQuestions(customTopic, 10, room.triviaHistory);
            } catch (error) {
              if (rooms.get(roomKey)?.gameState !== trivia) return;
              trivia.players.forEach((p) => {
                p.ready = false;
              });
              trivia.triviaOptions = {
                customTopic,
                aiGenerationError: error instanceof Error ? error.message : 'Please try again.',
              };
              broadcastGameState(roomKey, room, io);
              return;
            }
            if (rooms.get(roomKey)?.gameState !== trivia) return;
          }
          if (playerCount === 2 && !trivia && room.gameId !== 'starwake') {
            const p1 = room.gameState.players.find((p: any) => p.player === 1);
            const p2 = room.gameState.players.find((p: any) => p.player === 2);
            if (p1 && p2) {
              p1.player = 2;
              p2.player = 1;
              for (const p of [p1, p2]) {
                if (socketRooms.has(p.id)) socketRooms.set(p.id, { roomKey, playerNumber: p.player });
              }
              io.to(p1.id).emit('player-role', { player: 2 });
              io.to(p2.id).emit('player-role', { player: 1 });
            }
          }
          clearTimeout(aiTimers.get(roomKey));
          aiTimers.delete(roomKey);
          const drawingOptions = room.gameId === 'pictionary'
            ? { timerDuration: room.gameState.timerDuration, roundsPerPlayer: room.gameState.roundsPerPlayer }
            : undefined;
          const prevGridSize = room.gameId === 'jigsaw' ? room.gameState.gridSize : undefined;
          const prevBlazingTimer = room.gameId === 'blazing-eights' ? room.gameState.turnTimerSeconds : undefined;
          if (room.gameId === 'snakes-ladders') {
            const snakes = game as typeof import('./games/snakesLadders.js');
            room.gameState = snakes.resetState(room.gameState.players, room.gameState);
          } else if (room.gameId === 'blazing-eights') {
            room.gameState = (game.resetState as any)(room.gameState.players, prevBlazingTimer ?? 0);
          } else {
            room.gameState = game.resetState(room.gameState.players);
          }
          if (trivia && !customTopic) room.gameState.triviaOptions = trivia.triviaOptions;
          if (nextDeck) room.gameState.triviaOptions = { customTopic, aiQuestions: nextDeck };
          if (prevGridSize !== undefined) {
            const jigsawMod = gamesRegistry['jigsaw'] as any;
            if (jigsawMod?.setGridSize) jigsawMod.setGridSize(room, prevGridSize);
          }
          if (drawingOptions) Object.assign(room.gameState, drawingOptions);
          room.drawing = undefined;
          room.gameState.moveHistory = [];
          room.recap = undefined;
          if (room.recapConversations) room.recapConversations.clear();
          broadcastGameState(roomKey, room, io);
          triggerAIMoveIfActive(roomKey, room, io);
          startBingoTimer(roomKey, room, io);
          scheduleBomb(roomKey, room, io);
          scheduleBlazingEightsTimer(roomKey, room, io);

          if (room.gameId === 'jigsaw') {
            const jigsawMod = gamesRegistry['jigsaw'] as any;
            if (jigsawMod?.onGameStart) {
              jigsawMod.onGameStart(room);
              broadcastGameState(roomKey, room, io);
            }
          }

          if (room.gameId === 'trivia') {
            stopTriviaTimers(roomKey);
            const mod = gamesRegistry['trivia'];
            if (mod?.onGameStart) {
              const p = mod.onGameStart(room);
              const promise = p ? Promise.resolve(p) : Promise.resolve();
              promise.then(() => {
                const r = rooms.get(roomKey);
                if (r) {
                  broadcastGameState(roomKey, r, io);
                  scheduleTriviaNextPhase(roomKey, io);
                }
              });
            }
          }

          if (room.gameId === 'infinite-word-chain') {
            const mod = gamesRegistry['infinite-word-chain'];
            if (mod?.onGameStart) {
              const p = mod.onGameStart(room);
              const promise = p ? Promise.resolve(p) : Promise.resolve();
              promise.then(() => {
                const r = rooms.get(roomKey);
                if (r) {
                  broadcastGameState(roomKey, r, io);
                }
              });
            }
          }

          if (room.gameId === 'escape-room') {
            const mod = gamesRegistry['escape-room'];
            if (mod?.onGameStart) {
              const p = mod.onGameStart(room);
              const promise = p ? Promise.resolve(p) : Promise.resolve();
              promise.then(() => {
                const r = rooms.get(roomKey);
                if (r) {
                  broadcastGameState(roomKey, r, io);
                }
              });
            }
          }

          if (room.gameId === 'pictionary') {
            stopPictionaryTimer(roomKey);
            const mod = gamesRegistry['pictionary'];
            if (mod?.onGameStart) {
              const p = mod.onGameStart(room);
              const promise = p ? Promise.resolve(p) : Promise.resolve();
              promise.then(() => {
                const r = rooms.get(roomKey);
                if (r) {
                  broadcastGameState(roomKey, r, io);
                }
              });
            }
          }
        }
      }
    },

    addAI(roomKey: string, difficulty: 'easy' | 'medium' | 'hard', socket: Socket, io: SocketIOServer) {
      if (!rooms.has(roomKey)) {
        socket.emit('room-error', { message: 'Room does not exist.' });
        return;
      }
      const room = rooms.get(roomKey)!;
      const host = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!host || host.player !== 1) {
        socket.emit('room-error', { message: 'Only the host can manage AI opponents.' });
        return;
      }
      if (room.gameStarted) {
        socket.emit('room-error', { message: 'Game has already started.' });
        return;
      }
      if (!VALID_DIFFICULTIES.has(difficulty)) {
        socket.emit('room-error', { message: 'Invalid AI difficulty.' });
        return;
      }
      if (room.gameId === 'starwake' || room.gameId === 'spot-it' || room.gameId === 'blazing-eights') {
        socket.emit('room-error', { message: 'AI opponents are not available for this game.' });
        return;
      }
      const gameConfig = gamesConfig.find((g: any) => g.id === room.gameId);
      const maxPlayers = gameConfig?.maxPlayers ?? 2;
      if (room.gameState.players.length >= maxPlayers) {
        socket.emit('room-error', { message: 'Room is full.' });
        return;
      }
      const playerNumber = room.gameState.players.length + 1;
      const diffLabel = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
      room.gameState.players.push({
        id: 'ai-opponent',
        player: playerNumber,
        ready: true,
        name: `Computer (${diffLabel})`,
        isAI: true,
        difficulty
      });
      broadcastGameState(roomKey, room, io);
    },

    changeDifficulty(roomKey: string, difficulty: 'easy' | 'medium' | 'hard', socket: Socket, io: SocketIOServer) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (room.gameStarted) return;
      const host = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!host || host.player !== 1) return;
      if (!VALID_DIFFICULTIES.has(difficulty)) return;
      const aiPlayer = room.gameState.players.find((p: any) => p.isAI);
      if (aiPlayer) {
        aiPlayer.difficulty = difficulty;
        const diffLabel = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
        aiPlayer.name = `Computer (${diffLabel})`;
        broadcastGameState(roomKey, room, io);
      }
    },

    removeAI(roomKey: string, socket: Socket, io: SocketIOServer) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (room.gameStarted) return;
      const host = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!host || host.player !== 1) return;
      const playerIndex = room.gameState.players.findIndex((p: any) => p.isAI);
      if (playerIndex !== -1) {
        room.gameState.players.splice(playerIndex, 1);
        room.gameState.players.forEach((p: any, idx: number) => {
          p.player = idx + 1;
          p.ready = false;
          if (p.id !== 'ai-opponent') {
            socketRooms.set(p.id, { roomKey, playerNumber: p.player });
            io.to(p.id).emit('player-role', { player: p.player });
          }
        });
        broadcastGameState(roomKey, room, io);
      }
    },

    setTriviaOptions(roomKey: string, socket: Socket, data: { categorySlug?: string; categoryName?: string; difficulty?: string; customTopic?: string }, io: SocketIOServer) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (room.gameId !== 'trivia') return;
      const host = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!host || host.player !== 1) return;

      const topic = data.customTopic ? sanitizeTopic(data.customTopic) : undefined;
      const options = room.gameState.triviaOptions;
      if (room.gameStarted || options?.isGeneratingAi) return;
      const existingAiQuestions = topic && options?.customTopic === topic ? options.aiQuestions : undefined;

      room.gameState.triviaOptions = {
        categorySlug: data.categorySlug,
        categoryName: data.categoryName,
        difficulty: data.difficulty,
        customTopic: topic,
        aiQuestions: existingAiQuestions,
      };
      broadcastGameState(roomKey, room, io);
    },

    async generateAiTriviaQuestions(roomKey: string, socket: Socket, data: { customTopic: string }, io: SocketIOServer) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (room.gameId !== 'trivia') return;
      const host = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!host || host.player !== 1) return;

      const topic = sanitizeTopic(data.customTopic);
      if (!topic || room.gameStarted || room.gameState.triviaOptions?.isGeneratingAi) return;

      room.gameState.triviaOptions = {
        ...room.gameState.triviaOptions,
        customTopic: topic,
        isGeneratingAi: true,
        aiGenerationError: undefined,
        aiQuestions: undefined,
      };
      broadcastGameState(roomKey, room, io);

      try {
        const questions = await generateAiQuestions(topic, 10, room.triviaHistory);
        const updatedRoom = rooms.get(roomKey);
        if (!updatedRoom) return;

        updatedRoom.gameState.triviaOptions = {
          ...updatedRoom.gameState.triviaOptions,
          isGeneratingAi: false,
          aiQuestions: questions,
          aiGenerationError: undefined,
        };
        broadcastGameState(roomKey, updatedRoom, io);
      } catch (err: any) {
        const updatedRoom = rooms.get(roomKey);
        if (!updatedRoom) return;

        updatedRoom.gameState.triviaOptions = {
          ...updatedRoom.gameState.triviaOptions,
          isGeneratingAi: false,
          aiGenerationError: err.message || 'Failed to generate AI questions.',
        };
        broadcastGameState(roomKey, updatedRoom, io);
      }
    },

    setPictionaryOptions(roomKey: string, socket: Socket, data: { timerDuration: number; roundsPerPlayer?: number }, io: SocketIOServer) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (room.gameId !== 'pictionary' || room.gameStarted) return;
      const host = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!host || host.player !== 1) return;
      if (typeof data?.timerDuration !== 'number' || !Number.isFinite(data.timerDuration)) return;
      const duration = Math.max(15, Math.min(180, Math.floor(data.timerDuration)));
      room.gameState.timerDuration = duration;
      room.gameState.timeRemaining = duration;
      if (data.roundsPerPlayer !== undefined) {
        if (typeof data.roundsPerPlayer !== 'number' || !Number.isFinite(data.roundsPerPlayer)) return;
        const rpp = Math.max(1, Math.min(10, Math.floor(data.roundsPerPlayer)));
        room.gameState.roundsPerPlayer = rpp;
      }
      broadcastGameState(roomKey, room, io);
    },

    setEscapeRoomOptions(roomKey: string, socket: Socket, data: { roomId: string }, io: SocketIOServer) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (room.gameId !== 'escape-room') return;
      const host = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!host || host.player !== 1) return;
      const game = gamesRegistry['escape-room'] as any;
      if (game.setRoom) {
        game.setRoom(room, data.roomId);
      }
      broadcastGameState(roomKey, room, io);
    },

    setSnakesLaddersOptions(
      roomKey: string,
      socket: Socket,
      data: { boardType: 'classic' | 'random'; gridSize: number; snakesCount: number; laddersCount: number },
      io: SocketIOServer
    ) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (room.gameId !== 'snakes-ladders' || room.gameStarted) return;
      const host = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!host || host.player !== 1) return;
      if (data?.boardType !== 'classic' && data?.boardType !== 'random') return;
      if (
        typeof data.gridSize !== 'number' || !Number.isFinite(data.gridSize)
        || typeof data.snakesCount !== 'number' || !Number.isFinite(data.snakesCount)
        || typeof data.laddersCount !== 'number' || !Number.isFinite(data.laddersCount)
      ) return;

      room.gameState.boardType = data.boardType;
      room.gameState.gridSize = Math.max(8, Math.min(12, Math.floor(data.gridSize)));
      room.gameState.snakesCount = Math.max(1, Math.min(25, Math.floor(data.snakesCount)));
      room.gameState.laddersCount = Math.max(1, Math.min(25, Math.floor(data.laddersCount)));

      const game = gamesRegistry['snakes-ladders'] as any;
      if (game.recreateBoard) {
        game.recreateBoard(room.gameState);
      }
      broadcastGameState(roomKey, room, io);
    },

    setJigsawOptions(
      roomKey: string,
      socket: Socket,
      data: { gridSize: 4 | 6 | 8 },
      io: SocketIOServer
    ) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (room.gameId !== 'jigsaw' || room.gameStarted) return;
      const host = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!host || host.player !== 1) return;
      if (!VALID_JIGSAW_GRID_SIZES.has(data?.gridSize)) return;

      const game = gamesRegistry['jigsaw'] as any;
      if (game.setGridSize) {
        game.setGridSize(room, data.gridSize);
      }
      broadcastGameState(roomKey, room, io);
    },

    setBlazingEightsOptions(
      roomKey: string,
      socket: Socket,
      data: { turnTimerSeconds: number },
      io: SocketIOServer
    ) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      if (room.gameId !== 'blazing-eights' || room.gameStarted) return;
      const host = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!host || host.player !== 1) return;
      if (typeof data?.turnTimerSeconds !== 'number' || !Number.isFinite(data.turnTimerSeconds)) return;

      const game = gamesRegistry['blazing-eights'] as any;
      if (game?.setTurnTimer) {
        game.setTurnTimer(room.gameState, data.turnTimerSeconds);
      }
      broadcastGameState(roomKey, room, io);
    },

    sendChat(roomKey: string, socket: Socket, data: { text: string }, io: SocketIOServer) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      const player = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!player) return;
      if (!data || typeof data.text !== 'string') return;
      const text = data.text.trim().slice(0, 200);
      if (!text) return;
      const message: ChatMessage = {
        player: player.player,
        playerName: player.name || `Player ${player.player}`,
        text,
        timestamp: Date.now(),
      };
      if (!room.chatMessages) room.chatMessages = [];
      room.chatMessages.push(message);
      if (room.chatMessages.length > 100) {
        room.chatMessages.shift();
      }
      io.to(roomKey).emit('chat-message', message);
    },

    getChatMessages(roomKey: string, socket: Socket) {
      if (!rooms.has(roomKey)) return;
      const room = rooms.get(roomKey)!;
      const player = room.gameState.players.find((p: any) => p.id === socket.id);
      if (!player) return;
      socket.emit('chat-history', room.chatMessages || []);
    },

    updateDrawing(roomKey: string, socket: Socket, roundId: string, input: DrawingStroke) {
      const room = rooms.get(roomKey);
      if (room?.gameId !== 'pictionary' || room.gameState.phase !== 'drawing') return;
      const seat = socketRooms.get(socket.id);
      if (seat?.roomKey !== roomKey || seat.playerNumber !== room.gameState.currentDrawer
        || roundId !== room.gameState.roundId || Date.now() >= room.gameState.deadline) return;
      const stroke = validateStroke(input);
      if (!stroke) return;
      const drawing = room.drawing ??= blankDrawing(roundId);
      if (!record(drawing, stroke)) return;
      const update = { roundId, sequence: drawing.sequence, stroke };
      socket.to(roomKey).emit('canvas-update', update);
      socket.emit('canvas-update', update);
    },

    restoreDrawing(roomKey: string, socket: Socket) {
      const room = rooms.get(roomKey);
      if (room?.gameId !== 'pictionary' || socketRooms.get(socket.id)?.roomKey !== roomKey) return;
      socket.emit('canvas-snapshot', room.drawing ?? blankDrawing(room.gameState.roundId));
    },

    getSocketRoom(socketId: string) {
      return socketRooms.get(socketId);
    },
  };
  return manager;
}

function validateStroke(input: DrawingStroke): DrawingStroke | undefined {
  const point = (p: { x: number; y: number }) => p && Number.isFinite(p.x) && Number.isFinite(p.y)
    && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;
  const action = input?.action;
  if (action === 'clear' || action === 'undo') return { action };
  if (action !== 'line' && action !== 'fill') return;
  const { color } = input;
  if (typeof color !== 'string' || !/^#[a-f0-9]{6}$/i.test(color)) return;
  if (action === 'fill') {
    if (point(input.point)) return { action, color, point: { x: input.point.x, y: input.point.y } };
    return;
  }
  const { points, width, start } = input;
  if (typeof start !== 'boolean' || !Number.isInteger(width) || width < 1 || width > 40
    || !Array.isArray(points) || !points.length || points.length > 16 || !points.every(point)) return;
  return { action, color, width, start, points: points.map(({ x, y }) => ({ x, y })) };
}
