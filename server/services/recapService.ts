import type { RecapReport } from '../../src/types/shared.js';
import { callDeepSeek, isLLMConfigured } from './deepseek.js';
import {
  getRecapConversationSystemPrompt,
  getRecapPrompt,
  getRecapSystemPrompt,
} from './prompts.js';
import { analyzeMatch, isRecapSupported, RECAP_SUPPORTED_GAMES } from './recap/index.js';
import { parseRecapResponse } from './recap/parser.js';
import { getPlayerName } from './recap/types.js';

export { isRecapSupported, RECAP_SUPPORTED_GAMES };

export interface GenerateRecapResult {
  report: RecapReport;
  canRetry: boolean;
}

function getPlayerMatchStatus(winnerPlayer: 1 | 2 | 0, playerNum: 1 | 2): 'WINNER' | 'LOST' | 'TIE' {
  if (winnerPlayer === 0) return 'TIE';
  return winnerPlayer === playerNum ? 'WINNER' : 'LOST';
}

export async function generateRecap(gameId: string, gameState: any): Promise<GenerateRecapResult | null> {
  const analysis = analyzeMatch(gameId, gameState);
  if (!analysis) return null;

  if (!isLLMConfigured()) {
    return {
      report: analysis.fallbackReport,
      canRetry: false,
    };
  }

  try {
    const raw = await callDeepSeek({
      messages: [
        { role: 'system', content: getRecapSystemPrompt() },
        { role: 'user', content: getRecapPrompt(analysis) },
      ],
      temperature: 0.7,
      maxTokens: 600,
    });
    const parsed = parseRecapResponse(raw, analysis);
    return {
      report: parsed.report,
      canRetry: parsed.usedFallback,
    };
  } catch (error) {
    console.error('Error calling LLM API for match recap:', error);
    return {
      report: analysis.fallbackReport,
      canRetry: true,
    };
  }
}

export async function recapConversation(
  gameId: string,
  gameState: any,
  report: RecapReport,
  conversationHistory: Array<{ role: string; content: string }>,
  question: string,
  askingPlayerNum: 1 | 2 = 1,
): Promise<string> {
  const analysis = analyzeMatch(gameId, gameState);
  if (!analysis) {
    return 'AI Recap is not supported for this game.';
  }

  const askingPlayerName = getPlayerName(gameState?.players, askingPlayerNum);
  const askingPlayerStatus = getPlayerMatchStatus(analysis.winnerPlayer, askingPlayerNum);

  if (!isLLMConfigured()) {
    if (askingPlayerStatus === 'LOST') {
      return `Offline summary: ${askingPlayerName}, ${report.turningPoint} Configure DEEPSEEK_API_KEY or OPENROUTER_API_KEY for live AI follow-up answers.`;
    }
    if (askingPlayerStatus === 'WINNER') {
      return `Offline summary: Nice win, ${askingPlayerName}! ${report.turningPoint} Configure DEEPSEEK_API_KEY or OPENROUTER_API_KEY for live AI follow-up answers.`;
    }
    return `Offline summary: Deadlocked finish, ${askingPlayerName}! ${report.turningPoint} Configure DEEPSEEK_API_KEY or OPENROUTER_API_KEY for live AI follow-up answers.`;
  }

  const systemPrompt = getRecapConversationSystemPrompt(
    analysis,
    report,
    askingPlayerNum,
    askingPlayerName,
    askingPlayerStatus,
  );

  try {
    const answer = await callDeepSeek({
      messages: [
        { role: 'system', content: systemPrompt },
        ...conversationHistory,
        { role: 'user', content: question },
      ],
      temperature: 0.7,
      maxTokens: 500,
    });
    return answer
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .trim();
  } catch (error) {
    console.error('Error calling LLM API for recap follow-up:', error);
    return 'Sorry, I hit an API snag answering that question. Please try again in a moment.';
  }
}
