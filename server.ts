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
import * as starwake from './server/games/starwake.js';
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
const corsOrigin: string | false = isProd ? (allowedOrigin || false) : '*';

if (isProd && !allowedOrigin) {
  console.warn('[SECURITY] Running in production mode without ALLOWED_ORIGIN configured. Cross-origin CORS requests are disabled.');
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
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ['\'self\''],
      scriptSrc: ['\'self\''],
      styleSrc: ['\'self\'', '\'unsafe-inline\''],
      imgSrc: ['\'self\'', 'data:', 'blob:'],
      connectSrc: ['\'self\'', 'ws:', 'wss:', ...(allowedOrigin ? [allowedOrigin] : [])],
      fontSrc: ['\'self\'', 'data:'],
      mediaSrc: ['\'self\'', 'data:', 'blob:'],
      objectSrc: ['\'none\''],
      baseUri: ['\'self\''],
      frameAncestors: ['\'self\''],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

const server = createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 512 * 1024,
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST'],
  },
});

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getClientIp(socket: Socket): string {
  if (trustProxy) {
    const forwarded = socket.handshake.headers['x-forwarded-for'];
    if (typeof forwarded === 'string') {
      const parts = forwarded.split(',').map((part) => part.trim()).filter(Boolean);
      if (parts.length > 0) {
        return parts[parts.length - 1];
      }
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
  if (typeof corsOrigin === 'string') {
    res.setHeader('Access-Control-Allow-Origin', corsOrigin);
  }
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
  starwake,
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

  socket.on('create-room', (payload: unknown) => {
    const ip = getClientIp(socket);
    if (!globalRateLimiter.consume(`create:${ip}`, 10, 60000)) {
      socket.emit('room-error', { message: 'Creating rooms too quickly. Please wait a moment.' });
      return;
    }
    const gameId = isRecord(payload) && typeof payload.gameId === 'string' ? payload.gameId : 'black-hole';
    const roomKey = rooms.createRoom(gameId, socket);
    if (roomKey) {
      console.log(`Room created: ${roomKey}, Player 1: ${socket.id}, Game: ${gameId}`);
    }
  });

  socket.on('join-room', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    const ip = getClientIp(socket);
    if (!globalRateLimiter.consume(`join:${ip}`, 20, 60000)) {
      socket.emit('room-error', { message: 'Joining rooms too quickly. Please wait a moment.' });
      return;
    }
    const gameId = typeof payload.gameId === 'string' ? payload.gameId : '';
    rooms.joinRoom(payload.roomKey, gameId, socket, io);
  });

  socket.on('validate-room', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    const ip = getClientIp(socket);
    if (!globalRateLimiter.consume(`validate:${ip}`, 30, 60000)) {
      socket.emit('room-validation-error', { message: 'Too many room checks. Please wait a moment.' });
      return;
    }
    rooms.validateRoom(payload.roomKey, socket);
  });

  socket.on('make-move', (data: unknown) => {
    if (!isRecord(data) || typeof data.roomKey !== 'string') return;
    rooms.makeMove(data, socket, io).catch((err) => {
      console.error('Error in make-move:', err);
      socket.emit('invalid-move', { message: 'Failed to process move.' });
    });
  });

  socket.on('request-recap', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    const ip = getClientIp(socket);
    if (!globalRateLimiter.consume(`recap:${ip}`, 5, 60000)) {
      socket.emit('recap-error', { message: 'Recap requested too frequently.' });
      return;
    }
    rooms.requestRecap(payload.roomKey, socket, io, { retry: Boolean(payload.retry) });
  });

  socket.on('recap-question', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string' || typeof payload.question !== 'string') return;
    const ip = getClientIp(socket);
    if (!globalRateLimiter.consume(`ai-recap:${ip}`, 6, 60000)) {
      socket.emit('recap-error', { message: 'Asking questions too fast. Please slow down.' });
      return;
    }
    rooms.recapQuestion(payload.roomKey, socket, { question: payload.question });
  });

  socket.on('new-game', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    rooms.newGame(payload.roomKey, socket, io).catch((err) => {
      console.error('Error in new-game:', err);
      socket.emit('room-error', { message: 'Failed to start a new game.' });
    });
  });

  socket.on('leave-room', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    rooms.leaveRoom(payload.roomKey, socket, io);
  });

  socket.on('toggle-ready', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    rooms.toggleReady(payload.roomKey, socket, io);
  });

  socket.on('rename-player', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string' || typeof payload.name !== 'string') return;
    rooms.renamePlayer(payload.roomKey, socket, payload.name, io);
  });

  socket.on('start-game', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    rooms.startGame(payload.roomKey, socket, io);
  });

  socket.on('add-ai', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    const difficulty = typeof payload.difficulty === 'string' ? payload.difficulty : 'hard';
    rooms.addAI(payload.roomKey, difficulty as 'easy' | 'medium' | 'hard', socket, io);
  });

  socket.on('change-difficulty', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string' || typeof payload.difficulty !== 'string') return;
    rooms.changeDifficulty(payload.roomKey, payload.difficulty as 'easy' | 'medium' | 'hard', socket, io);
  });

  socket.on('remove-ai', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    rooms.removeAI(payload.roomKey, socket, io);
  });

  socket.on('set-trivia-options', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    rooms.setTriviaOptions(payload.roomKey, socket, {
      categorySlug: typeof payload.categorySlug === 'string' ? payload.categorySlug : undefined,
      categoryName: typeof payload.categoryName === 'string' ? payload.categoryName : undefined,
      difficulty: typeof payload.difficulty === 'string' ? payload.difficulty : undefined,
      customTopic: typeof payload.customTopic === 'string' ? payload.customTopic : undefined,
    }, io);
  });

  socket.on('generate-ai-trivia-questions', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string' || typeof payload.customTopic !== 'string') return;
    const ip = getClientIp(socket);
    if (!globalRateLimiter.consume(`ai-trivia:${ip}`, 5, 60000)) {
      socket.emit('trivia-options-error', { message: 'Generating questions too frequently. Please wait a minute.' });
      return;
    }
    rooms.generateAiTriviaQuestions(payload.roomKey, socket, { customTopic: payload.customTopic }, io).catch((err) => {
      console.error('Error in generate-ai-trivia-questions:', err);
      socket.emit('trivia-options-error', { message: 'Failed to generate AI questions.' });
    });
  });

  socket.on('set-pictionary-options', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    rooms.setPictionaryOptions(payload.roomKey, socket, {
      timerDuration: payload.timerDuration,
      roundsPerPlayer: payload.roundsPerPlayer,
    }, io);
  });

  socket.on('set-escape-room-options', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string' || typeof payload.roomId !== 'string') return;
    rooms.setEscapeRoomOptions(payload.roomKey, socket, { roomId: payload.roomId }, io);
  });

  socket.on('set-snakes-ladders-options', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    rooms.setSnakesLaddersOptions(payload.roomKey, socket, {
      boardType: payload.boardType,
      gridSize: payload.gridSize,
      snakesCount: payload.snakesCount,
      laddersCount: payload.laddersCount,
    }, io);
  });

  socket.on('set-jigsaw-options', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    rooms.setJigsawOptions(payload.roomKey, socket, { gridSize: payload.gridSize }, io);
  });

  socket.on('set-blazing-eights-options', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    rooms.setBlazingEightsOptions(payload.roomKey, socket, { turnTimerSeconds: payload.turnTimerSeconds }, io);
  });

  socket.on('send-chat', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string' || typeof payload.text !== 'string') return;
    if (!globalRateLimiter.consume(`chat:${socket.id}`, 30, 10000)) {
      return;
    }
    rooms.sendChat(payload.roomKey, socket, { text: payload.text }, io);
  });

  socket.on('get-chat', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    rooms.getChatMessages(payload.roomKey, socket);
  });

  socket.on('draw-stroke', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string' || !isRecord(payload.stroke)) return;
    if (!globalRateLimiter.consume(`draw:${socket.id}`, 120, 1000)) return;
    if (typeof payload.roundId !== 'string') return;
    if (payload.stroke.action === 'fill' && !globalRateLimiter.consume(`draw-fill:${socket.id}`, 6, 2000)) return;
    rooms.updateDrawing(payload.roomKey, socket, payload.roundId, payload.stroke as any);
  });

  socket.on('get-canvas', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string') return;
    if (!globalRateLimiter.consume(`restore:${socket.id}`, 5, 1000)) return;
    rooms.restoreDrawing(payload.roomKey, socket);
  });

  socket.on('report-bug', async (data: unknown) => {
    const ip = getClientIp(socket);
    if (!globalRateLimiter.consume(`bug:${ip}`, 2, 120000) || !globalRateLimiter.consume(`bug:${socket.id}`, 2, 120000)) {
      socket.emit('bug-report-error', { message: 'Too many bug reports submitted. Please wait a couple minutes.' });
      return;
    }
    try {
      const result = await evaluateBugReport(data as any);
      if (result.rejected) {
        socket.emit('bug-report-error', { message: result.reason || 'Bug report rejected as spam/invalid.' });
        return;
      }
      const categorySlug = (result.category || 'Other').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const issue = await createGitHubIssue({
        title: result.formattedTitle!,
        body: result.formattedBody!,
        labels: ['bug', categorySlug || 'other'],
      });
      socket.emit('bug-report-success', { issueUrl: issue.html_url });
    } catch (err: any) {
      console.error('Error reporting bug:', err);
      socket.emit('bug-report-error', { message: 'Failed to submit bug report. Please try again later.' });
    }
  });

  socket.on('reconnect-room', (payload: unknown) => {
    if (!isRecord(payload) || typeof payload.roomKey !== 'string' || typeof payload.playerNumber !== 'number') return;
    const ip = getClientIp(socket);
    if (!globalRateLimiter.consume(`reconnect:${ip}`, 20, 60000)) {
      socket.emit('reconnect-fail', { message: 'Too many reconnect attempts. Please wait a moment.' });
      return;
    }
    const sessionToken = typeof payload.sessionToken === 'string' ? payload.sessionToken : undefined;
    rooms.reconnectRoom(payload.roomKey, payload.playerNumber, socket, io, sessionToken);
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
