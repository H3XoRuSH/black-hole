import { globalRateLimiter } from '../utils/rateLimiter.js';

export interface DeepSeekChatOptions {
  messages: Array<{ role: string; content: string }>;
  temperature?: number;
  maxTokens?: number;
  thinking?: { type: 'enabled' | 'disabled'; budget_tokens?: number };
}

const MAX_TOKENS_CAP = 2500;
const LLM_TIMEOUT_MS = 15_000;
const LLM_MAX_CALLS_PER_MIN = Number(process.env.LLM_MAX_CALLS_PER_MIN) || 30;
const LLM_MAX_CALLS_PER_HOUR = Number(process.env.LLM_MAX_CALLS_PER_HOUR) || 300;

function enforceGlobalLLMBudget(): void {
  if (
    !globalRateLimiter.consume('llm:global:min', LLM_MAX_CALLS_PER_MIN, 60_000)
    || !globalRateLimiter.consume('llm:global:hour', LLM_MAX_CALLS_PER_HOUR, 3_600_000)
  ) {
    throw new Error('Global AI budget limit reached. Please try again later.');
  }
}

function clampMaxTokens(maxTokens?: number): number {
  if (typeof maxTokens !== 'number' || !Number.isFinite(maxTokens) || maxTokens <= 0) {
    return 1000;
  }
  return Math.min(Math.floor(maxTokens), MAX_TOKENS_CAP);
}

function getDeepSeekKey(): string | undefined {
  return process.env.DEEPSEEK_API_KEY;
}

function getOpenRouterKey(): string | undefined {
  return process.env.OPENROUTER_API_KEY;
}

export const isDeepSeekConfigured = !!process.env.DEEPSEEK_API_KEY;

export function isLLMConfigured(): boolean {
  return Boolean(getDeepSeekKey() || getOpenRouterKey());
}

async function deepSeekFetch(model: string, options: DeepSeekChatOptions): Promise<string> {
  const apiKey = getDeepSeekKey();
  if (!apiKey) {
    throw new Error('DEEPSEEK_API_KEY is not configured.');
  }

  const response = await fetch('https://api.deepseek.com/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    body: JSON.stringify({
      model,
      messages: options.messages,
      thinking: options.thinking ?? { type: 'disabled' },
      stream: false,
      temperature: options.temperature ?? 0.7,
      max_tokens: clampMaxTokens(options.maxTokens)
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`DeepSeek API returned error ${response.status}: ${errorText}`);
  }

  const data: any = await response.json();
  const message = data.choices?.[0]?.message;
  const content = message?.content || message?.reasoning_content;
  if (!content) {
    throw new Error('Invalid response structure from DeepSeek API.');
  }
  return content;
}

async function openRouterFetch(model: string, options: DeepSeekChatOptions): Promise<string> {
  const apiKey = getOpenRouterKey();
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured.');
  }

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    body: JSON.stringify({
      model,
      messages: options.messages,
      stream: false,
      temperature: options.temperature ?? 0.7,
      max_tokens: clampMaxTokens(options.maxTokens),
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenRouter API returned error ${response.status}: ${errorText}`);
  }

  const data: any = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Invalid response structure from OpenRouter API.');
  }
  return content;
}

async function callDeepSeekWithFallback(model: string, label: string, options: DeepSeekChatOptions): Promise<string> {
  enforceGlobalLLMBudget();

  if (getDeepSeekKey()) {
    try {
      return await deepSeekFetch(model, options);
    } catch (error) {
      console.warn(`${label} failed, falling back to OpenRouter:`, error);
    }
  }

  if (getOpenRouterKey()) {
    return openRouterFetch('openrouter/free', options);
  }

  throw new Error('No LLM provider configured (DeepSeek or OpenRouter).');
}

export function callDeepSeek(options: DeepSeekChatOptions): Promise<string> {
  return callDeepSeekWithFallback('deepseek-flash', 'DeepSeek', options);
}
