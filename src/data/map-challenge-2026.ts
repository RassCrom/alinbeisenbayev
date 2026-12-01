import data from './map-challenge-2026.json';

/*
 * The 2026 #30DayMapChallenge as posted on LinkedIn: one entry per day posted,
 * with its theme, media and the post's numbers on 1 December 2026, plus the
 * account's totals for the month. Built from the LinkedIn analytics export by
 * the script that made the post's media; the post text lives in
 * src/content/blog/30-day-map-challenge-2026.mdx.
 */

export interface ChallengeImage {
  kind: 'image';
  src: string;
  width: number;
  height: number;
  /** Narrower copies, as "url 640w" pairs, for a srcset. */
  srcSet?: string;
  alt: string;
}

export interface ChallengeVideo {
  kind: 'video';
  src: string;
  width: number;
  height: number;
  poster: string;
  /** The post was meant to be heard, so it is not muted. */
  sound: boolean;
  alt: string;
}

export interface ChallengeDay {
  day: number;
  theme: string;
  title: string;
  /** ISO date the map was posted. */
  date: string;
  url: string;
  /** The post's numbers from my LinkedIn export; null when it went out on someone else's profile. */
  impressions: number | null;
  engagements: number | null;
  /** Whose profile the post went out on, when it was not mine. */
  postedBy?: string;
  media: ChallengeImage | ChallengeVideo;
  thumb: string;
  sources: string;
  tools: string;
  credits?: string[];
}

export interface ChallengeTotals {
  from: string;
  to: string;
  impressions: number;
  reached: number;
  engagements: number;
  newFollowers: number;
  followers: number;
}

export const challengeDays = data.days as ChallengeDay[];

/** A day whose post has numbers in my export. */
export type CountedDay = ChallengeDay & { impressions: number; engagements: number };
export const countedDays = challengeDays.filter((entry): entry is CountedDay => entry.impressions !== null);
export const challengeTotals = data.totals as ChallengeTotals;

export function challengeDay(day: number): ChallengeDay {
  const found = challengeDays.find((entry) => entry.day === day);
  if (!found) throw new Error(`No #30DayMapChallenge entry for day ${day}`);
  return found;
}

/** 1,046,056 */
export const formatCount = (value: number) => value.toLocaleString('en-GB');

/** 195,230 -> "195K", 9,240 -> "9.2K" */
export function formatCompact(value: number): string {
  if (value >= 100_000) return `${Math.round(value / 1000)}K`;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(value);
}

/** "2026-11-04" -> "4 November" */
export function formatDayMonth(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
}
