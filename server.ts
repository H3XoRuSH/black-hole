import express from 'express';
import { createServer } from 'http';
import { Server, Socket } from 'socket.io';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import helmet from 'helmet';
import * as blackHole from './server/games/blackHole.js';
import * as connectFour from './server/games/connectFour.js';
import * as dotsAndBoxes from './server/games/dotsAndBoxes.js';
import * as battleship from './server/games/battleship.js';
import * as checkers from './server/games/checkers.js';
import * as bingo from './server/games/bingo.js';
import * as trivia from './server/games/trivia.js';
import * as wordBomb from './server/games/word-bomb.js';
import * as infiniteWordChain from './server/games/infinite-word-chain.js';
import * as pictionary from './server/games/pictionary.js';
import * as escapeRoom from './server/games/escapeRoom.js';
import * as snakesLadders from './server/games/snakesLadders.js';
import * as jigsaw from './server/games/jigsaw.js';
import * as spotIt from './server/games/spotIt.js';
import * as blazingEights from './server/games/blazingEights.js';
import { createRoomManager } from './server/roomManager.js';
import { evaluateBugReport, createGitHubIssue } from './server/services/bugReportService.js';
import escapeRooms from './server/data/escape-rooms/rooms.js';
import { globalRateLimiter } from './server/utils/rateLimiter.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const distPath = path.join(__dirname, 'dist');
const indexPath = path.join(distPath, 'index.html');

let cachedIndex: string | null = null;
try {
  cachedIndex = fs.readFileSync(indexPath, 'utf-8');
} catch {
  console.warn('dist/index.html not found, run `npm run build` first');
}

const isProd = process.env.NODE_ENV === 'production';
const allowedOrigin = process.env.ALLOWED_ORIGIN;
const corsOrigin = isProd && allowedOrigin ? allowedOrigin : '*';

if (isProd && !allowedOrigin) {
  console.warn('[SECURITY] Running in production mode without ALLOWED_ORIGIN configured. CORS is defaulting to "*".');
}

const trustProxy = process.env.TRUST_PROXY === 'true' || process.env.TRUST_PROXY === '1';

if (isProd && !trustProxy) {
  console.info('[INFO] TRUST_PROXY is not enabled. If running behind a reverse proxy (e.g. Nginx, Cloudflare), set TRUST_PROXY=true to ensure proper client IP rate limiting.');
}

const app = express();
if (trustProxy) {
  app.set('trust proxy', 1);
}

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST'],
  },
});

function getClientIp(socket: Socket): string {
  if (trustProxy) {
    const forwarded = socket.handshake.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') {
      return forwarded.split(',')[0].trim();
    }
  }
  return socket.handshake.address || socket.id;
}

io.use((socket, next) => {
  const ip = getClientIp(socket);
  if (!globalRateLimiter.consume(`conn:${ip}`, 120, 60000)) {
    return next(new Error('Too many connection attempts. Please try again later.'));
  }
  next();
});

app.use('/assets', express.static(path.join(distPath, 'assets'), {
  maxAge: '1y',
  immutable: true,
}));

app.use(express.static(distPath, { index: false }));

const cleanupSw = `self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',(e)=>e.waitUntil((async()=>{(await caches.keys()).forEach(k=>caches.delete(k));(await self.registration.unregister())})()));`;

app.get(/^\/(sw|service-worker)\.js$/, (req, res) => {
  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Cache-Control', 'no-store');
  res.send(cleanupSw);
});

app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

app.use('/api/escape-rooms', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', corsOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
    return;
  }
  next();
});

app.get('/api/escape-rooms', (req, res) => {
  try {
    const list = Object.values(escapeRooms)
      .filter((r) => r.nodes.some((n) => n.isMeta))
      .map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        difficulty: r.difficulty,
      }));
    res.json(list);
  } catch {
    res.status(500).json({ error: 'Failed to fetch escape rooms.' });
  }
});

app.get('/api/escape-rooms/:id', (req, res) => {
  try {
    const { id } = req.params;
    const room = escapeRooms[id];
    if (!room) {
      res.status(404).json({ error: `Escape room with ID "${id}" not found` });
      return;
    }
    res.json(room);
  } catch {
    res.status(500).json({ error: 'Failed to fetch escape room details.' });
  }
});

app.get('*', (req, res) => {
  if (cachedIndex) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.send(cachedIndex);
  } else {
    res.status(200).type('text/plain').send('Backend server is running.');
  }
});

const rooms = createRoomManager({
  'black-hole': blackHole as any,
  'connect-four': connectFour as any,
  'dots-and-boxes': dotsAndBoxes as any,
  'battleship': battleship as any,
  'checkers': checkers as any,
  'bingo': bingo as any,
  'trivia': trivia as any,
  'word-bomb': wordBomb as any,
  'infinite-word-chain': infiniteWordChain as any,
  'pictionary': pictionary as any,
  'escape-room': escapeRoom as any,
  'snakes-ladders': snakesLadders as any,
  'jigsaw': jigsaw as any,
  'spot-it': spotIt as any,
  'blazing-eights': blazingEights as any,
});

io.on('connection', (socket: Socket) => {
  console.log('A player connected:', socket.id);

  socket.on('create-room', ({ gameId } = { gameId: 'black-hole' }) => {
    const ip = getClientIp(socket);
    if (!globalRateLimiter.consume(`create:${ip}`, 10, 60000)) {
      socket.emit('room-error', { message: 'Creating rooms too quickly. Please wait a moment.' });
      return;
    }
    const safeGameId = typeof gameId === 'string' ? gameId : 'black-hole';
    const roomKey = rooms.createRoom(safeGameId, socket);
    console.log(`Room created: ${roomKey}, Player 1: ${socket.id}, Game: ${safeGameId}`);
  });

  socket.on('join-room', ({ roomKey, gameId }: { roomKey: string; gameId: string }) => {
    if (typeof roomKey !== 'string') return;
    rooms.joinRoom(roomKey, gameId, socket, io);
  });

  socket.on('validate-room', ({ roomKey }: { roomKey: string }) => {
    if (typeof roomKey !== 'string') return;
    rooms.validateRoom(roomKey, socket);
  });

  socket.on('make-move', (data: any) => {
    rooms.makeMove(data, socket, io);
  });

  socket.on('request-recap', ({ roomKey, retry }: { roomKey: string; retry?: boolean }) => {
    if (typeof roomKey !== 'string') return;
    if (!globalRateLimiter.consume(`recap:${socket.id}`, 5, 60000)) {
      socket.emit('recap-error', { message: 'Recap requested too frequently.' });
      return;
    }
    rooms.requestRecap(roomKey, socket, io, { retry: Boolean(retry) });
  });

  socket.on('recap-question', ({ roomKey, question }: { roomKey: string; question: string }) => {
    if (typeof roomKey !== 'string' || typeof question !== 'string') return;
    if (!globalRateLimiter.consume(`ai-recap:${socket.id}`, 6, 60000)) {
      socket.emit('recap-error', { message: 'Asking questions too fast. Please slow down.' });
      return;
    }
    rooms.recapQuestion(roomKey, socket, { question });
  });

  socket.on('new-game', ({ roomKey }: { roomKey: string }) => {
    if (typeof roomKey !== 'string') return;
    rooms.newGame(roomKey, socket, io);
  });

  socket.on('leave-room', ({ roomKey }: { roomKey: string }) => {
    if (typeof roomKey !== 'string') return;
    rooms.leaveRoom(roomKey, socket, io);
  });

  socket.on('toggle-ready', ({ roomKey }: { roomKey: string }) => {
    if (typeof roomKey !== 'string') return;
    rooms.toggleReady(roomKey, socket, io);
  });

  socket.on('rename-player', ({ roomKey, name }: { roomKey: string; name: string }) => {
    if (typeof roomKey !== 'string' || typeof name !== 'string') return;
    rooms.renamePlayer(roomKey, socket, name, io);
  });

  socket.on('start-game', ({ roomKey }: { roomKey: string }) => {
    if (typeof roomKey !== 'string') return;
    rooms.startGame(roomKey, socket, io);
  });

  socket.on('add-ai', ({ roomKey, difficulty }: { roomKey: string; difficulty?: 'easy' | 'medium' | 'hard' }) => {
    if (typeof roomKey !== 'string') return;
    rooms.addAI(roomKey, difficulty || 'hard', socket, io);
  });

  socket.on('change-difficulty', ({ roomKey, difficulty }: { roomKey: string; difficulty: 'easy' | 'medium' | 'hard' }) => {
    if (typeof roomKey !== 'string') return;
    rooms.changeDifficulty(roomKey, difficulty, socket, io);
  });

  socket.on('remove-ai', ({ roomKey }: { roomKey: string }) => {
    if (typeof roomKey !== 'string') return;
    rooms.removeAI(roomKey, socket, io);
  });

  socket.on('set-trivia-options', ({ roomKey, categorySlug, categoryName, difficulty, customTopic }: { roomKey: string; categorySlug?: string; categoryName?: string; difficulty?: string; customTopic?: string }) => {
    if (typeof roomKey !== 'string') return;
    rooms.setTriviaOptions(roomKey, socket, { categorySlug, categoryName, difficulty, customTopic }, io);
  });

  socket.on('generate-ai-trivia-questions', ({ roomKey, customTopic }: { roomKey: string; customTopic: string }) => {
    if (typeof roomKey !== 'string') return;
    if (!globalRateLimiter.consume(`ai-trivia:${socket.id}`, 5, 60000)) {
      socket.emit('trivia-options-error', { message: 'Generating questions too frequently. Please wait a minute.' });
      return;
    }
    rooms.generateAiTriviaQuestions(roomKey, socket, { customTopic }, io);
  });

  socket.on('set-pictionary-options', ({ roomKey, timerDuration, roundsPerPlayer }: { roomKey: string; timerDuration: number; roundsPerPlayer?: number }) => {
    if (typeof roomKey !== 'string') return;
    rooms.setPictionaryOptions(roomKey, socket, { timerDuration, roundsPerPlayer }, io);
  });

  socket.on('set-escape-room-options', ({ roomKey, roomId }: { roomKey: string; roomId: string }) => {
    if (typeof roomKey !== 'string') return;
    rooms.setEscapeRoomOptions(roomKey, socket, { roomId }, io);
  });

  socket.on('set-snakes-ladders-options', ({ roomKey, boardType, gridSize, snakesCount, laddersCount }: { roomKey: string; boardType: 'classic' | 'random'; gridSize: number; snakesCount: number; laddersCount: number }) => {
    if (typeof roomKey !== 'string') return;
    rooms.setSnakesLaddersOptions(roomKey, socket, { boardType, gridSize, snakesCount, laddersCount }, io);
  });

  socket.on('set-jigsaw-options', ({ roomKey, gridSize }: { roomKey: string; gridSize: 4 | 6 | 8 }) => {
    if (typeof roomKey !== 'string') return;
    rooms.setJigsawOptions(roomKey, socket, { gridSize }, io);
  });

  socket.on('set-blazing-eights-options', ({ roomKey, turnTimerSeconds }: { roomKey: string; turnTimerSeconds: number }) => {
    if (typeof roomKey !== 'string') return;
    rooms.setBlazingEightsOptions(roomKey, socket, { turnTimerSeconds }, io);
  });

  socket.on('send-chat', ({ roomKey, text }: { roomKey: string; text: string }) => {
    if (typeof roomKey !== 'string') return;
    if (!globalRateLimiter.consume(`chat:${socket.id}`, 30, 10000)) {
      return;
    }
    rooms.sendChat(roomKey, socket, { text }, io);
  });

  socket.on('get-chat', ({ roomKey }: { roomKey: string }) => {
    if (typeof roomKey !== 'string') return;
    rooms.getChatMessages(roomKey, socket);
  });

  socket.on('draw-stroke', ({ roomKey, stroke }: { roomKey: string; stroke: any }) => {
    if (typeof roomKey !== 'string' || !stroke) return;
    const roomInfo = rooms.getSocketRoom(socket.id);
    if (!roomInfo || roomInfo.roomKey !== roomKey) return;
    socket.to(roomKey).emit('draw-stroke', { stroke });
  });

  socket.on('clear-canvas', ({ roomKey }: { roomKey: string }) => {
    if (typeof roomKey !== 'string') return;
    const roomInfo = rooms.getSocketRoom(socket.id);
    if (!roomInfo || roomInfo.roomKey !== roomKey) return;
    socket.to(roomKey).emit('clear-canvas');
  });

  socket.on('report-bug', async (data) => {
    const ip = getClientIp(socket);
    if (!globalRateLimiter.consume(`bug:${ip}`, 2, 120000) || !globalRateLimiter.consume(`bug:${socket.id}`, 2, 120000)) {
      socket.emit('bug-report-error', { message: 'Too many bug reports submitted. Please wait a couple minutes.' });
      return;
    }
    try {
      const result = await evaluateBugReport(data);
      if (result.rejected) {
        socket.emit('bug-report-error', { message: result.reason || 'Bug report rejected as spam/invalid.' });
        return;
      }
      const issue = await createGitHubIssue({
        title: result.formattedTitle!,
        body: result.formattedBody!,
        labels: ['bug', (data?.category || 'other').toString().toLowerCase().replace(/\s+/g, '-')]
      });
      socket.emit('bug-report-success', { issueUrl: issue.html_url });
    } catch (err: any) {
      console.error('Error reporting bug:', err);
      socket.emit('bug-report-error', { message: 'Failed to submit bug report. Please try again later.' });
    }
  });

  socket.on('reconnect-room', ({ roomKey, playerNumber, sessionToken }: { roomKey: string; playerNumber: number; sessionToken?: string }) => {
    if (typeof roomKey !== 'string') return;
    rooms.reconnectRoom(roomKey, playerNumber, socket, io, sessionToken);
  });

  socket.on('disconnect', () => {
    rooms.handleDisconnect(socket.id, io);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  escapeRoom.initializeEscapeRooms().catch((err) => {
    console.error('Failed to initialize escape rooms:', err);
  });
});
