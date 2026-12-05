import {
  DEFAULT_STORY_PRICE_BY_LENGTH,
  STORY_PRICE_BY_LENGTH,
  STORY_PRICE_RIAL_BY_LENGTH,
  resolveStoryPricesToman,
} from './config';

describe('public story pricing config (SEC-2026-007)', () => {
  it('exposes real production per-length prices in toman and rial by default', () => {
    expect(DEFAULT_STORY_PRICE_BY_LENGTH).toEqual({
      SHORT: 499_000,
      MEDIUM: 699_000,
      LONG: 999_000,
    });
    expect(STORY_PRICE_BY_LENGTH).toEqual(DEFAULT_STORY_PRICE_BY_LENGTH);
    expect(STORY_PRICE_RIAL_BY_LENGTH).toEqual({
      SHORT: 4_990_000,
      MEDIUM: 6_990_000,
      LONG: 9_990_000,
    });
  });

  it('accepts valid monotonic env overrides and falls back safely on invalid ones', () => {
    expect(
      resolveStoryPricesToman({
        NEXT_PUBLIC_STORY_PRICE_SHORT: '550000',
        NEXT_PUBLIC_STORY_PRICE_MEDIUM: '750000',
        NEXT_PUBLIC_STORY_PRICE_LONG: '1050000',
      }),
    ).toEqual({ SHORT: 550_000, MEDIUM: 750_000, LONG: 1_050_000 });

    // Non-monotonic overrides fall back to defaults.
    expect(
      resolveStoryPricesToman({
        NEXT_PUBLIC_STORY_PRICE_SHORT: '900000',
        NEXT_PUBLIC_STORY_PRICE_MEDIUM: '600000',
      }),
    ).toEqual(DEFAULT_STORY_PRICE_BY_LENGTH);
  });
});
