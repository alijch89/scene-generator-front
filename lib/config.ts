/**
 * @file config.ts
 * @description Exposes public pricing configuration in display and API storage units.
 *
 * Each video length has its own one-time price. There are no plans or credit
 * packs — you pay once for the story you make.
 *
 * The backend owns the authoritative server-side price table and derives every
 * order amount from the selected length. The frontend values are display-only
 * and are never sent as part of a story request.
 */

import type { StoryLength } from '@/lib/types';

/** Default production display prices in Iranian toman (SEC-2026-007). */
export const DEFAULT_STORY_PRICE_BY_LENGTH: Record<StoryLength, number> = {
  SHORT: 499_000,
  MEDIUM: 699_000,
  LONG: 999_000,
};

const parseTomanPrice = (raw: string | undefined, fallback: number): number => {
  if (!raw || !/^\d+$/.test(raw.trim())) return fallback;
  const value = Number(raw.trim());
  return Number.isSafeInteger(value) && value >= 1_000 ? value : fallback;
};

/** Resolves display prices in toman from optional build-time env overrides. */
export function resolveStoryPricesToman(
  env: Record<string, string | undefined> = process.env,
): Record<StoryLength, number> {
  const short = parseTomanPrice(
    env.NEXT_PUBLIC_STORY_PRICE_SHORT,
    DEFAULT_STORY_PRICE_BY_LENGTH.SHORT,
  );
  const medium = parseTomanPrice(
    env.NEXT_PUBLIC_STORY_PRICE_MEDIUM,
    DEFAULT_STORY_PRICE_BY_LENGTH.MEDIUM,
  );
  const long = parseTomanPrice(
    env.NEXT_PUBLIC_STORY_PRICE_LONG,
    DEFAULT_STORY_PRICE_BY_LENGTH.LONG,
  );
  if (short > medium || medium > long) {
    return { ...DEFAULT_STORY_PRICE_BY_LENGTH };
  }
  return { SHORT: short, MEDIUM: medium, LONG: long };
}

/** تومان — what the marketing pages print for each requested video length. */
export const STORY_PRICE_BY_LENGTH: Record<StoryLength, number> =
  resolveStoryPricesToman();

/** ریال — the unit the API stores and `faPrice` expects. */
export const STORY_PRICE_RIAL_BY_LENGTH: Record<StoryLength, number> = {
  SHORT: STORY_PRICE_BY_LENGTH.SHORT * 10,
  MEDIUM: STORY_PRICE_BY_LENGTH.MEDIUM * 10,
  LONG: STORY_PRICE_BY_LENGTH.LONG * 10,
};
