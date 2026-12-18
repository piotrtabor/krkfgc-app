/**
 * The themes the seed creates to reproduce today's look (T2, 0022). They
 * are recognized by name, so their names are locked (issue 11, Decisions);
 * `createRoom` also starts new rooms on bijatyki by name.
 */
export const SEEDED_THEMES = ['bijatyki', 'krashout'] as const

export const isSeededTheme = (name: string) => (SEEDED_THEMES as readonly string[]).includes(name)
export type SeededTheme = (typeof SEEDED_THEMES)[number]
