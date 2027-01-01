import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import Menu from '../components/Menu.vue';
import Offline from '../components/games/Offline.vue';

const Lobby = () => import('../components/Lobby.vue');
const BlackHole = () => import('../components/games/BlackHole.vue');
const ConnectFour = () => import('../components/games/ConnectFour.vue');
const DotsAndBoxes = () => import('../components/games/DotsAndBoxes.vue');
const Battleship = () => import('../components/games/Battleship.vue');
const Checkers = () => import('../components/games/Checkers.vue');
const Bingo = () => import('../components/games/Bingo.vue');
const Trivia = () => import('../components/games/Trivia.vue');
const Starwake = () => import('../components/games/Starwake.vue');
const WordBomb = () => import('../components/games/WordBomb.vue');
const InfiniteWordChain = () => import('../components/games/InfiniteWordChain.vue');
const Pictionary = () => import('../components/games/Pictionary.vue');
const EscapeRoom = () => import('../components/games/EscapeRoom.vue');
const EscapeRoomCatalog = () => import('../components/games/EscapeRoomCatalog.vue');
const SnakesLadders = () => import('../components/games/SnakesLadders.vue');
const Jigsaw = () => import('../components/games/Jigsaw.vue');
const SpotIt = () => import('../components/games/SpotIt.vue');
const BlazingEights = () => import('../components/games/BlazingEights.vue');

const routes: Array<RouteRecordRaw> = [
  {
    path: '/offline',
    name: 'Offline',
    component: Offline,
    meta: { title: 'Offline - Gab\'s Arcade', robots: 'noindex, nofollow' },
  },
  {
    path: '/menu',
    name: 'Menu',
    component: Menu,
    meta: { title: 'Gab\'s Arcade' },
  },
  {
    path: '/black-hole/lobby',
    name: 'Lobby',
    component: Lobby,
    props: { gameId: 'black-hole', gameName: 'Black Hole' },
    meta: { title: 'Black Hole - Gab\'s Arcade' },
  },
  {
    path: '/black-hole/game/:roomKey',
    name: 'Game',
    component: BlackHole,
    props: true,
    meta: { title: 'Black Hole - Gab\'s Arcade' },
  },
  {
    path: '/connect-four/lobby',
    name: 'ConnectFourLobby',
    component: Lobby,
    props: { gameId: 'connect-four', gameName: 'Connect Four' },
    meta: { title: 'Connect Four - Gab\'s Arcade' },
  },
  {
    path: '/connect-four/game/:roomKey',
    name: 'ConnectFourGame',
    component: ConnectFour,
    props: true,
    meta: { title: 'Connect Four - Gab\'s Arcade' },
  },
  {
    path: '/dots-and-boxes/lobby',
    name: 'DotsAndBoxesLobby',
    component: Lobby,
    props: { gameId: 'dots-and-boxes', gameName: 'Dots and Boxes' },
    meta: { title: 'Dots and Boxes - Gab\'s Arcade' },
  },
  {
    path: '/dots-and-boxes/game/:roomKey',
    name: 'DotsAndBoxesGame',
    component: DotsAndBoxes,
    props: true,
    meta: { title: 'Dots and Boxes - Gab\'s Arcade' },
  },
  {
    path: '/bingo/lobby',
    name: 'BingoLobby',
    component: Lobby,
    props: { gameId: 'bingo', gameName: 'Bingo' },
    meta: { title: 'Bingo - Gab\'s Arcade' },
  },
  {
    path: '/bingo/game/:roomKey',
    name: 'BingoGame',
    component: Bingo,
    props: true,
    meta: { title: 'Bingo - Gab\'s Arcade' },
  },
  {
    path: '/trivia/lobby',
    name: 'TriviaLobby',
    component: Lobby,
    props: { gameId: 'trivia', gameName: 'Trivia' },
    meta: { title: 'Trivia - Gab\'s Arcade' },
  },
  {
    path: '/trivia/game/:roomKey',
    name: 'TriviaGame',
    component: Trivia,
    props: true,
    meta: { title: 'Trivia - Gab\'s Arcade' },
  },
  {
    path: '/starwake/lobby',
    name: 'StarwakeLobby',
    component: Lobby,
    props: { gameId: 'starwake', gameName: 'Starwake' },
    meta: { title: 'Starwake - Gab\'s Arcade' },
  },
  {
    path: '/starwake/game/:roomKey',
    name: 'StarwakeGame',
    component: Starwake,
    props: true,
    meta: { title: 'Starwake - Gab\'s Arcade' },
  },
  {
    path: '/word-bomb/lobby',
    name: 'WordBombLobby',
    component: Lobby,
    props: { gameId: 'word-bomb', gameName: 'Word Bomb' },
    meta: { title: 'Word Bomb - Gab\'s Arcade' },
  },
  {
    path: '/word-bomb/game/:roomKey',
    name: 'WordBombGame',
    component: WordBomb,
    props: true,
    meta: { title: 'Word Bomb - Gab\'s Arcade' },
  },
  {
    path: '/infinite-word-chain/lobby',
    name: 'InfiniteWordChainLobby',
    component: Lobby,
    props: { gameId: 'infinite-word-chain', gameName: 'Infinite Word Chain' },
    meta: { title: 'Infinite Word Chain - Gab\'s Arcade' },
  },
  {
    path: '/infinite-word-chain/game/:roomKey',
    name: 'InfiniteWordChainGame',
    component: InfiniteWordChain,
    props: true,
    meta: { title: 'Infinite Word Chain - Gab\'s Arcade' },
  },
  {
    path: '/checkers/lobby',
    name: 'CheckersLobby',
    component: Lobby,
    props: { gameId: 'checkers', gameName: 'Checkers' },
    meta: { title: 'Checkers - Gab\'s Arcade' },
  },
  {
    path: '/checkers/game/:roomKey',
    name: 'CheckersGame',
    component: Checkers,
    props: true,
    meta: { title: 'Checkers - Gab\'s Arcade' },
  },
  {
    path: '/pictionary/lobby',
    name: 'PictionaryLobby',
    component: Lobby,
    props: { gameId: 'pictionary', gameName: 'Pictionary' },
    meta: { title: 'Pictionary - Gab\'s Arcade' },
  },
  {
    path: '/pictionary/game/:roomKey',
    name: 'PictionaryGame',
    component: Pictionary,
    props: true,
    meta: { title: 'Pictionary - Gab\'s Arcade' },
  },
  {
    path: '/battleship/lobby',
    name: 'BattleshipLobby',
    component: Lobby,
    props: { gameId: 'battleship', gameName: 'Battleship' },
    meta: { title: 'Battleship - Gab\'s Arcade' },
  },
  {
    path: '/battleship/game/:roomKey',
    name: 'BattleshipGame',
    component: Battleship,
    props: true,
    meta: { title: 'Battleship - Gab\'s Arcade' },
  },
  {
    path: '/escape-room',
    name: 'EscapeRoomCatalog',
    component: EscapeRoomCatalog,
    meta: { title: 'Escape Rooms - Gab\'s Arcade' },
  },
  {
    path: '/escape-room/play/:roomId',
    name: 'EscapeRoomPlay',
    component: EscapeRoom,
    props: true,
    meta: { title: 'Escape Room - Gab\'s Arcade' },
  },
  {
    path: '/escape-room/lobby',
    redirect: '/escape-room',
  },
  {
    path: '/escape-room/game/:roomKey',
    redirect: '/escape-room',
  },
  {
    path: '/snakes-ladders/lobby',
    name: 'SnakesLaddersLobby',
    component: Lobby,
    props: { gameId: 'snakes-ladders', gameName: 'Snakes and Ladders' },
    meta: { title: 'Snakes and Ladders - Gab\'s Arcade' },
  },
  {
    path: '/snakes-ladders/game/:roomKey',
    name: 'SnakesLaddersGame',
    component: SnakesLadders,
    props: true,
    meta: { title: 'Snakes and Ladders - Gab\'s Arcade' },
  },
  {
    path: '/jigsaw/lobby',
    name: 'JigsawLobby',
    component: Lobby,
    props: { gameId: 'jigsaw', gameName: 'Jigsaw Puzzle' },
    meta: { title: 'Jigsaw Puzzle - Gab\'s Arcade' },
  },
  {
    path: '/jigsaw/game/:roomKey',
    name: 'JigsawGame',
    component: Jigsaw,
    props: true,
    meta: { title: 'Jigsaw Puzzle - Gab\'s Arcade' },
  },
  {
    path: '/spot-it/lobby',
    name: 'SpotItLobby',
    component: Lobby,
    props: { gameId: 'spot-it', gameName: 'Pattern Hunt' },
    meta: { title: 'Pattern Hunt - Gab\'s Arcade' },
  },
  {
    path: '/spot-it/game/:roomKey',
    name: 'SpotItGame',
    component: SpotIt,
    props: true,
    meta: { title: 'Pattern Hunt - Gab\'s Arcade' },
  },
  {
    path: '/blazing-eights/lobby',
    name: 'BlazingEightsLobby',
    component: Lobby,
    props: { gameId: 'blazing-eights', gameName: 'Blazing Eights' },
    meta: { title: 'Blazing Eights - Gab\'s Arcade' },
  },
  {
    path: '/blazing-eights/game/:roomKey',
    name: 'BlazingEightsGame',
    component: BlazingEights,
    props: true,
    meta: { title: 'Blazing Eights - Gab\'s Arcade' },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/menu',
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    } else {
      return { top: 0 };
    }
  },
});

router.afterEach((to) => {
  document.title = (to.meta.title as string) || 'Gab\'s Arcade';

  let robotsMeta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
  if (to.meta.robots) {
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = to.meta.robots as string;
  } else if (robotsMeta) {
    robotsMeta.remove();
  }
});

export default router;
