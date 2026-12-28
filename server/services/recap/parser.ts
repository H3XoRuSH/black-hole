import type { RecapAward, RecapReport } from '../../../src/types/shared.js';
import type { MatchAnalysis } from './types.js';

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/(?<!\*)\*(?!\*)(.*?)(?<!\*)\*(?!\*)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function extractJsonObject(raw: string): Record<string, any> | null {
  const trimmed = raw.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const tryParse = (candidate: string): Record<string, any> | null => {
    try {
      const parsed = JSON.parse(candidate);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  };

  const direct = tryParse(unfenced);
  if (direct) return direct;

  const firstBrace = unfenced.indexOf('{');
  const lastBrace = unfenced.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return tryParse(unfenced.slice(firstBrace, lastBrace + 1));
  }

  return null;
}

function normalizeAwards(rawAwards: unknown, analysis: MatchAnalysis): RecapAward[] {
  const fallbackByPlayer = new Map<1 | 2, RecapAward>(
    analysis.fallbackReport.awards.map((award) => [award.player, award]),
  );
  const resolved = new Map<1 | 2, RecapAward>();

  if (Array.isArray(rawAwards)) {
    for (const item of rawAwards) {
      if (!item || typeof item !== 'object') continue;
      const pRaw = Number((item as any).player);
      const player: 1 | 2 | null = pRaw === 1 ? 1 : pRaw === 2 ? 2 : null;
      if (!player || resolved.has(player)) continue;

      const fb = fallbackByPlayer.get(player)!;
      const title = cleanText((item as any).title, 40) || fb.title;
      const reason = cleanText((item as any).reason, 120) || fb.reason;
      const emojiRaw = typeof (item as any).emoji === 'string' ? (item as any).emoji.trim() : '';
      const emoji = emojiRaw && emojiRaw.length <= 8 ? emojiRaw : fb.emoji;

      resolved.set(player, {
        player,
        playerName: player === 1 ? analysis.p1Name : analysis.p2Name,
        emoji,
        title,
        reason,
      });
    }
  }

  return [1, 2].map((player) => resolved.get(player as 1 | 2) ?? fallbackByPlayer.get(player as 1 | 2)!);
}

export interface ParsedRecapResult {
  report: RecapReport;
  usedFallback: boolean;
}

export function parseRecapResponse(raw: string, analysis: MatchAnalysis): ParsedRecapResult {
  const fb = analysis.fallbackReport;
  const parsed = extractJsonObject(raw);

  if (parsed) {
    const story = cleanText(parsed.story, 600);
    if (!story) {
      return { report: fb, usedFallback: true };
    }

    const headline = cleanText(parsed.headline, 80) || fb.headline;
    const vibe = (cleanText(parsed.vibe, 36) || fb.vibe).toUpperCase();
    const turningPoint = cleanText(parsed.turningPoint, 240) || fb.turningPoint;
    const awards = normalizeAwards(parsed.awards, analysis);

    return {
      report: {
        headline,
        vibe,
        story,
        turningPoint,
        stats: analysis.stats,
        awards,
        source: 'ai',
      },
      usedFallback: false,
    };
  }

  // Graceful degradation if a fallback model returned plain prose instead of JSON.
  const plain = cleanText(raw, 600);
  if (plain.length >= 30 && !plain.startsWith('{') && !plain.startsWith('[')) {
    return {
      report: {
        ...fb,
        story: plain,
        source: 'ai',
      },
      usedFallback: false,
    };
  }

  return { report: fb, usedFallback: true };
}
