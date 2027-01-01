import { afterEach, describe, expect, it, vi } from 'vitest';
import { callDeepSeek } from '../deepseek.js';
import { fetchQuestions, generateAiQuestions } from '../triviaService.js';
import { createRoomManager } from '../../roomManager.js';
import * as trivia from '../../games/trivia.js';

vi.mock('../deepseek.js', () => ({ callDeepSeek: vi.fn() }));

const candidates = Array.from({ length: 12 }, (_, i) => ({
  question: `What is the value of expression ${i}?`,
  correctAnswer: String(i + 20),
}));

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('AI trivia deck size', () => {
  it('excludes recent wording, answers and aliases only for the same topic', async () => {
    const history = new Map();
    const first = { question: 'Who wrote Noli Me Tangere?', correctAnswer: 'José Rizal', acceptableAnswers: ['Rizal'] };
    vi.mocked(callDeepSeek)
      .mockResolvedValueOnce(JSON.stringify([first]))
      .mockResolvedValueOnce(JSON.stringify([
        { question: 'WHO wrote Noli Me Tangere!', correctAnswer: 'Someone else' },
        { question: 'Which novelist was born in Calamba?', correctAnswer: 'Jose Rizal' },
        { question: 'Who wrote El Filibusterismo?', correctAnswer: 'Rizal' },
        { question: 'What is the national flower?', correctAnswer: 'Sampaguita' },
      ]))
      .mockResolvedValueOnce(JSON.stringify([first]));
    await generateAiQuestions('Filipino Knowledge', 1, history);
    const next = await generateAiQuestions('filipino  KNOWLEDGE', 1, history);
    expect(next[0].correctAnswer).toBe('Sampaguita');
    expect(vi.mocked(callDeepSeek).mock.calls[1][0].messages[1].content).toContain(first.question);
    expect((await generateAiQuestions('Literature', 1, history))[0].correctAnswer).toBe('José Rizal');
  });

  it('keeps results on failed rematches and remembers successful decks across rooms', async () => {
    vi.useFakeTimers();
    const manager = createRoomManager({ trivia });
    const socket = { id: 'host', join: vi.fn(), leave: vi.fn(), emit: vi.fn(), to: () => ({ emit: vi.fn() }) } as any;
    const emit = vi.fn();
    const io = { to: () => ({ emit }) } as any;
    const state = () => emit.mock.calls.filter(([event]) => event === 'game-state').at(-1)![1];
    const roomKey = manager.createRoom('trivia', socket);
    const topic = { customTopic: 'Math' };
    const first = candidates.slice(0, 10);
    vi.mocked(callDeepSeek).mockResolvedValue(JSON.stringify(first));
    await manager.generateAiTriviaQuestions(roomKey, socket, topic, io);
    manager.toggleReady(roomKey, socket, io);
    manager.startGame(roomKey, socket, io);
    await vi.advanceTimersByTimeAsync(0);
    for (const [questionIndex, q] of first.entries()) {
      await manager.makeMove({ roomKey, action: 'submit-answer', questionIndex, answer: q.correctAnswer }, socket, io);
      await vi.advanceTimersByTimeAsync(3000);
    }
    await manager.newGame(roomKey, socket, io);
    expect(state().phase).toBe('game-over');
    expect(state().scores[1]).toBe(10);
    expect(state().triviaOptions.aiGenerationError).toContain('0 of 10');

    const second = first.map((_, i) => ({ question: `Evaluate problem ${i}?`, correctAnswer: String(50 + i) }));
    vi.mocked(callDeepSeek).mockResolvedValue(JSON.stringify([...first, ...second]));
    await manager.newGame(roomKey, socket, io);
    expect(state().phase).toBe('question-intro');
    expect(state().currentQuestion.question).toBe(second[0].question);
    expect(state()).not.toHaveProperty('questions');
    expect(vi.getTimerCount()).toBe(1);
    expect(state().currentQuestion).not.toHaveProperty('correctAnswer');
    expect(state().triviaOptions).not.toHaveProperty('aiQuestions');
    expect(state().scores[1]).toBe(0);
    manager.leaveRoom(roomKey, socket, io);
    const newRoom = manager.createRoom('trivia', socket);
    await manager.generateAiTriviaQuestions(newRoom, socket, topic, io);
    expect(state().triviaOptions.aiGenerationError).toContain('0 of 10');
  });

  it('keeps eight valid questions and fills the gaps without duplicates', async () => {
    vi.mocked(callDeepSeek)
      .mockResolvedValueOnce(JSON.stringify([
        ...candidates.slice(0, 8), null, { question: 'Blank?', correctAnswer: ' ' },
        { question: 'What is gravity?', correctAnswer: 'Gravity' },
      ]))
      .mockResolvedValueOnce(JSON.stringify(candidates.slice(7)));

    const deck = await generateAiQuestions('Math');
    expect(deck.map((q) => q.question)).toEqual(candidates.slice(0, 10).map((q) => q.question));
    expect(callDeepSeek).toHaveBeenCalledTimes(2);
  });

  it('reports an incomplete deck after bounded retries', async () => {
    vi.mocked(callDeepSeek).mockResolvedValue(JSON.stringify(candidates.slice(0, 8)));
    await expect(generateAiQuestions('Math')).rejects.toThrow('8 of 10');
    expect(callDeepSeek).toHaveBeenCalledTimes(3);
  });

  it('uses a full standard deck if both AI and the fallback API come up short', async () => {
    vi.mocked(callDeepSeek).mockResolvedValue(JSON.stringify(candidates.slice(0, 8)));
    vi.stubGlobal('fetch', vi.fn(async () => Response.json([{ question: { text: 'Example?' }, correctAnswer: 'Example' }])));
    const deck = await fetchQuestions(10, { customTopic: 'Math' });
    expect(deck).toHaveLength(10);
    expect(new Set(deck.map((q) => q.question)).size).toBe(10);
  });
});
